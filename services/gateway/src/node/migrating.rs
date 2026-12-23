//! Carrying hosted accounts across an integrity change (ADR 0131). When the seed starts with a
//! hApp whose DNAs changed, each person it hosts gets an app on the new version with the same
//! clones, and `archive::migrate_cell` moves their own records into it. The old app stays for
//! 30 days (`release.rs`); once nothing of it is left waiting it is disabled, so it stops
//! running but keeps its data. Everyone else's records are carried too (`archive::carry_cell`,
//! ADR 0146), so nobody's things wait for them to come back: private chats and projects by a
//! member's account, everything public by the seed's archivist (`carry_public`).

use std::collections::HashSet;
use std::path::Path;

use archive::{carry_cell, everyone, members_only, migrate_cell, CellReport};
use holochain::conductor::api::{AdminRequest, AdminResponse, AppInfo, CellInfo};
use holochain::prelude::*;
use holochain_types::app::{AppStatus, CreateCloneCellPayload};

use super::archivist::AsArchivist;
use super::Node;

/// What one start moved, over every hosted account.
#[derive(Debug, Default)]
pub struct Migration {
    pub accounts: usize,
    pub finished: usize,
    pub cells: CellReport,
    /// Other people's records carried across for them (ADR 0146), once per network.
    pub carried: CellReport,
}

impl Node {
    /// Move every hosted account still on an older hApp version. Twice, so a record waiting on
    /// someone later in the first pass moves in the second. Safe to repeat on every start.
    pub async fn migrate_hosted(&self, happ: &Path) -> anyhow::Result<Migration> {
        let mut total = Migration::default();
        let mut carried: HashSet<DnaHash> = HashSet::new();
        for round in 0..4 {
            if round > 0 {
                // Let the moves just made (other people's, other networks') reach this node.
                tokio::time::sleep(std::time::Duration::from_secs(15)).await;
            }
            let mut pass = Migration::default();
            for old in self.unfinished_old_apps().await? {
                pass.accounts += 1;
                let moved = self.migrate_account(&old, happ, &mut carried, &mut total.carried);
                match Box::pin(moved).await {
                    Ok(report) => {
                        let done = report.waiting == 0 && report.refused == 0;
                        add(&mut pass.cells, &report);
                        if done {
                            self.finish(&old.installed_app_id).await?;
                            pass.finished += 1;
                        }
                    }
                    Err(e) => tracing::warn!(app = %old.installed_app_id, error = %e, "migration"),
                }
            }
            add(&mut total.cells, &pass.cells);
            // A record retried next round was counted as waiting this one: keep only the last.
            total.cells.waiting = pass.cells.waiting;
            total.accounts = total.accounts.max(pass.accounts);
            total.finished += pass.finished;
            if pass.accounts == pass.finished {
                break;
            }
        }
        Ok(total)
    }

    /// The seed's archivist carries every public network it holds across (ADR 0146): its old
    /// app's cells, the same clones on the new version, then everyone's records in each. Run on
    /// every start while an old archivist app is kept (30 days); cheap once all have moved.
    pub async fn carry_public(&self, happ: &Path) -> anyhow::Result<CellReport> {
        let current = self.archivist_app(happ).await?;
        let mut total = CellReport::default();
        for old in self.old_archivists().await? {
            let mut new = current.clone();
            let calls = AsArchivist {
                node: self,
                agent: old.agent_pub_key.clone(),
            };
            let people = match provisioned_in(&old, "directory") {
                Ok(directory) => everyone(&calls, &directory).await,
                Err(_) => Vec::new(),
            };
            for (role, cells) in &old.cell_info {
                for cell in cells {
                    let (from, to) = match cell {
                        CellInfo::Provisioned(c) => {
                            (c.cell_id.clone(), provisioned_in(&new, role)?)
                        }
                        CellInfo::Cloned(c) => {
                            let to = Box::pin(self.same_clone(&mut new, role, c)).await?;
                            (c.cell_id.clone(), to)
                        }
                        CellInfo::Stem(_) => continue,
                    };
                    match Box::pin(carry_cell(&calls, &from, &calls, &to, &people)).await {
                        Ok(theirs) => add(&mut total, &theirs),
                        Err(e) => tracing::warn!(error = %e, "carrying public records"),
                    }
                }
            }
        }
        Ok(total)
    }

    async fn old_archivists(&self) -> anyhow::Result<Vec<AppInfo>> {
        let AdminResponse::AppsListed(apps) = self
            .admin(AdminRequest::ListApps {
                status_filter: None,
            })
            .await?
        else {
            return Ok(Vec::new());
        };
        let current = format!("archivist-{}", self.happ_version);
        Ok(apps
            .into_iter()
            .filter(|a| a.installed_app_id.starts_with("archivist-"))
            .filter(|a| a.installed_app_id != current)
            .filter(|a| matches!(a.status, AppStatus::Enabled))
            .collect())
    }

    /// Hosted people's apps of other hApp versions that are still enabled (not yet finished).
    async fn unfinished_old_apps(&self) -> anyhow::Result<Vec<AppInfo>> {
        let AdminResponse::AppsListed(apps) = self
            .admin(AdminRequest::ListApps {
                status_filter: None,
            })
            .await?
        else {
            return Ok(Vec::new());
        };
        let suffix = format!("-{}", self.happ_version);
        Ok(apps
            .into_iter()
            .filter(|a| a.installed_app_id.starts_with("person-"))
            .filter(|a| !a.installed_app_id.ends_with(&suffix))
            .filter(|a| matches!(a.status, AppStatus::Enabled))
            .collect())
    }

    /// The same account's app on this hApp version. A device's pass has to come along (ADR 0175:
    /// `docs/plans/MANY_DEVICES.md`, before the first reset that keeps people's data).
    async fn same_account(&self, agent: &AgentPubKey, happ: &Path) -> anyhow::Result<AppInfo> {
        let id = super::app_id(agent, &self.happ_version);
        if self.find_app(&id).await?.is_none() {
            self.install(&id, agent, happ, None).await?;
        }
        Box::pin(self.enable(&id)).await
    }

    /// One person: their app on this version, the same clones, then each cell's records.
    /// Each network is also walked once for everyone else's records (`carried` names those done).
    async fn migrate_account(
        &self,
        old: &AppInfo,
        happ: &Path,
        carried: &mut HashSet<DnaHash>,
        others: &mut CellReport,
    ) -> anyhow::Result<CellReport> {
        let agent = old.agent_pub_key.clone();
        let mut new = Box::pin(self.same_account(&agent, happ)).await?;
        let calls = AsArchivist {
            node: self,
            agent: agent.clone(),
        };
        let mut report = CellReport::default();
        for (role, cells) in &old.cell_info {
            for cell in cells {
                let (from, to, seed) = match cell {
                    CellInfo::Provisioned(c) => (
                        c.cell_id.clone(),
                        provisioned_in(&new, role)?,
                        c.dna_modifiers.network_seed.clone(),
                    ),
                    CellInfo::Cloned(c) => {
                        let to = Box::pin(self.same_clone(&mut new, role, c)).await?;
                        (c.cell_id.clone(), to, c.dna_modifiers.network_seed.clone())
                    }
                    CellInfo::Stem(_) => continue,
                };
                let moved = Box::pin(migrate_cell(&calls, &from, &calls, &to)).await?;
                tracing::info!(%agent, role, moved = moved.moved, already = moved.already,
                    waiting = moved.waiting, dropped = moved.dropped, refused = moved.refused,
                    "account network moved");
                add(&mut report, &moved);
                // Public networks are the archivist's to carry (`carry_public`).
                if members_only(role, &seed) && carried.insert(to.dna_hash().clone()) {
                    match Box::pin(carry_cell(&calls, &from, &calls, &to, &[])).await {
                        Ok(theirs) => add(others, &theirs),
                        Err(e) => tracing::warn!(error = %e, "carrying others' records"),
                    }
                }
            }
        }
        Ok(report)
    }

    /// The new app's clone with the old clone's seed and properties, created when missing.
    async fn same_clone(
        &self,
        new: &mut AppInfo,
        role: &str,
        old: &ClonedCell,
    ) -> anyhow::Result<CellId> {
        let same = |c: &CellInfo| match c {
            CellInfo::Cloned(c)
                if c.dna_modifiers.network_seed == old.dna_modifiers.network_seed
                    && c.dna_modifiers.properties == old.dna_modifiers.properties =>
            {
                Some(c.cell_id.clone())
            }
            _ => None,
        };
        if let Some(id) = new.cell_info.get(role).into_iter().flatten().find_map(same) {
            return Ok(id);
        }
        // The conductor stored the clone's properties as msgpack of the YAML value.
        let properties = YamlProperties::try_from(old.dna_modifiers.properties.clone())
            .map_err(|e| anyhow::anyhow!("clone properties: {e:?}"))?;
        let payload = CreateCloneCellPayload {
            role_name: role.to_string(),
            modifiers: DnaModifiersOpt::none()
                .with_network_seed(old.dna_modifiers.network_seed.clone())
                .with_properties(properties),
            membrane_proof: None,
            name: Some(old.name.clone()),
        };
        let clone = self
            .conductor
            .clone()
            .create_clone_cell(&new.installed_app_id, payload)
            .await
            .map_err(|e| anyhow::anyhow!("clone {role}: {e:?}"))?;
        new.cell_info
            .entry(role.to_string())
            .or_default()
            .push(CellInfo::Cloned(clone.clone()));
        Ok(clone.cell_id)
    }

    /// Everything moved: stop the old app but keep its data until `remove_stale_apps`.
    async fn finish(&self, id: &str) -> anyhow::Result<()> {
        self.admin(AdminRequest::DisableApp {
            installed_app_id: id.to_string(),
        })
        .await?;
        Ok(())
    }
}

fn provisioned_in(app: &AppInfo, role: &str) -> anyhow::Result<CellId> {
    super::archivist::provisioned(app, role)
}

fn add(sum: &mut CellReport, one: &CellReport) {
    sum.moved += one.moved;
    sum.already += one.already;
    sum.waiting += one.waiting;
    sum.dropped += one.dropped;
    sum.refused += one.refused;
}
