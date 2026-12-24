//! Carrying hosted accounts across an integrity change (ADR 0131). When the seed starts with a
//! hApp whose DNAs changed, each person it hosts gets an app on the new version with the same
//! device key and pass (ADR 0175) and the same clones, and `archive::migrate_cell` moves their own
//! records into it. The old app stays for 30 days (`release.rs`); once nothing of it is left
//! waiting it is marked as moved (`Store::mark_moved`) and stops running, but keeps its data.
//! Everyone else's records are carried too (`archive::carry_cell`, ADR 0146), so nobody's things
//! wait for them to come back: private chats and projects by a member's account, everything
//! public by the seed's archivist (`carrying.rs`).

use std::collections::HashSet;
use std::path::Path;

use anyhow::anyhow;
use archive::{
    can_move, carry_cell, invite_again, joined_with, left_behind, members_only, migrate_cell,
    rejoins_with, CellReport, Moving, Unmoved,
};
use holochain::conductor::api::{AdminRequest, AdminResponse, AppInfo, CellInfo};
use holochain::prelude::*;
use holochain_types::app::{AppStatus, CreateCloneCellPayload};

use super::archivist::{provisioned, AsArchivist};
use super::hosting::{app_id, person_in};
use super::sleeping::STAY_AWAKE;
use super::Node;
use crate::store::Store;

/// Times one start goes over what waits: a record may wait on someone moved later.
const ROUNDS: usize = 4;

/// What one start moved, over every hosted account.
#[derive(Debug, Default)]
pub struct Migration {
    pub accounts: usize,
    pub finished: usize,
    pub cells: CellReport,
    /// Other people's records carried across for them (ADR 0146), once per network.
    pub carried: CellReport,
    /// This is the last round of the start.
    last: bool,
}

impl Node {
    /// Move every hosted account still on an older hApp version. Twice, so a record waiting on
    /// someone later in the first pass moves in the second. Safe to repeat on every start.
    pub async fn migrate_hosted(&self, store: &Store, happ: &Path) -> anyhow::Result<Migration> {
        let mut total = Migration::default();
        let mut carried: HashSet<DnaHash> = HashSet::new();
        for round in 0..ROUNDS {
            if round > 0 {
                // Let the moves just made (other people's, other networks') reach this node.
                tokio::time::sleep(std::time::Duration::from_secs(15)).await;
            }
            let mut pass = Migration::default();
            // What waited last round is tried again: only what still waits counts.
            total.carried.waiting = 0;
            for old in self.unfinished_old_apps(store).await? {
                pass.accounts += 1;
                total.last = round + 1 == ROUNDS;
                let moved = self.wake_and_move(&old, happ, &mut carried, &mut total);
                match Box::pin(moved).await {
                    Ok(report) => {
                        pass.cells.add(&report);
                        if report.finished() {
                            store.mark_moved(&old.installed_app_id).await?;
                            pass.finished += 1;
                        }
                    }
                    Err(e) => tracing::warn!(app = %old.installed_app_id, error = %e, "migration"),
                }
            }
            println!("ROUND {round} {:?}", pass.cells);
            tracing::info!(round, moved = ?pass.cells, "hosted accounts, one round");
            total.cells.add(&pass.cells);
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

    /// Hosted people's apps of other hApp versions with something left to move, asleep or not.
    pub(super) async fn unfinished_old_apps(&self, store: &Store) -> anyhow::Result<Vec<AppInfo>> {
        let AdminResponse::AppsListed(apps) = self
            .admin(AdminRequest::ListApps {
                status_filter: None,
            })
            .await?
        else {
            return Ok(Vec::new());
        };
        let moved = store.moved_apps().await?;
        let suffix = format!("-{}", self.happ_version);
        Ok(apps
            .into_iter()
            .filter(|a| a.installed_app_id.starts_with("person-"))
            .filter(|a| !a.installed_app_id.ends_with(&suffix))
            .filter(|a| !moved.contains(&a.installed_app_id))
            .filter(|a| matches!(a.status, AppStatus::Enabled | AppStatus::Disabled(_)))
            .collect())
    }

    /// Move one account with both its apps awake. The old one stops again if everything moved or
    /// if it was asleep before: it keeps its data until `remove_stale_apps`.
    async fn wake_and_move(
        &self,
        old: &AppInfo,
        happ: &Path,
        carried: &mut HashSet<DnaHash>,
        total: &mut Migration,
    ) -> anyhow::Result<CellReport> {
        let _awake = STAY_AWAKE.lock().await;
        let slept = matches!(old.status, AppStatus::Disabled(_));
        // Not `wake`, which would give it the new version's coordinators.
        let old = Box::pin(self.enable(&old.installed_app_id)).await?;
        let moved = Box::pin(self.migrate_account(&old, happ, carried, total)).await;
        if slept || moved.as_ref().is_ok_and(CellReport::finished) {
            self.admin(AdminRequest::DisableApp {
                installed_app_id: old.installed_app_id,
            })
            .await?;
        }
        moved
    }

    /// The same account's app on this hApp version: the same person, written by the same device,
    /// which joins with the pass it has (ADR 0175). Fails rather than join without it, as the
    /// device would then be a person of its own.
    async fn same_account(&self, old: &AppInfo, happ: &Path) -> anyhow::Result<AppInfo> {
        let person = person_in(&old.installed_app_id)
            .ok_or_else(|| anyhow!("{} names nobody", old.installed_app_id))?;
        let id = app_id(&person, &self.happ_version);
        if self.find_app(&id).await?.is_none() {
            let calls = AsArchivist {
                node: self,
                agent: old.agent_pub_key.clone(),
            };
            let pass = joined_with(&calls, &provisioned(old, "directory")?).await?;
            self.install(&id, &old.agent_pub_key, happ, pass).await?;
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
        total: &mut Migration,
    ) -> anyhow::Result<CellReport> {
        let mut new = Box::pin(self.same_account(old, happ)).await?;
        let calls = |app: &AppInfo| AsArchivist {
            node: self,
            agent: app.agent_pub_key.clone(),
        };
        let (reads, writes) = (calls(old), calls(&new));
        let mut report = CellReport::default();
        let directory = provisioned(old, "directory")?;
        if !can_move(&reads, &directory).await? {
            return Ok(report);
        }
        let mut moving = Moving {
            leave: left_behind(&reads, &directory, &provisioned(old, "project")?).await?,
            ..Moving::default()
        };
        for (role, cell) in private_first(old) {
            let (from, to, seed) = match cell {
                CellInfo::Provisioned(c) => (
                    c.cell_id.clone(),
                    provisioned(&new, role)?,
                    c.dna_modifiers.network_seed.clone(),
                ),
                CellInfo::Cloned(c) => {
                    match Box::pin(self.same_clone(&reads, &mut new, role, c)).await {
                        Ok(to) => (c.cell_id.clone(), to, c.dna_modifiers.network_seed.clone()),
                        // One chat that can't move yet doesn't hold up the rest.
                        Err(e) => {
                            tracing::warn!(app = %old.installed_app_id, error = %e, "clone");
                            report.waiting += 1;
                            continue;
                        }
                    }
                }
                CellInfo::Stem(_) => continue,
            };
            moving.unmoved = Unmoved::now(role, days_since(new.installed_at), total.last);
            moving.private = members_only(role, &seed);
            let moved = Box::pin(migrate_cell(&reads, &from, &writes, &to, &mut moving)).await?;
            tracing::info!(app = %new.installed_app_id, role, ?moved, "account network moved");
            report.add(&moved);
            // Public networks are the archivist's to carry (`carry_public`).
            if moving.private && carried.insert(to.dna_hash().clone()) {
                match Box::pin(carry_cell(&reads, &from, &writes, &to, &[], &mut moving)).await {
                    Ok(theirs) => {
                        // Tried again next round, like one's own.
                        if theirs.waiting > 0 {
                            carried.remove(to.dna_hash());
                        }
                        total.carried.add(&theirs);
                    }
                    Err(e) => tracing::warn!(error = %e, "carrying others' records"),
                }
            }
            if role == "conversation" && matches!(cell, CellInfo::Cloned(_)) {
                let inbox = provisioned(&new, role)?;
                Box::pin(invite_again(&writes, &inbox, &to, &moving)).await?;
            }
        }
        Ok(report)
    }

    /// The new app's clone with the old clone's seed and properties, joined with the same proof;
    /// created when missing.
    pub(super) async fn same_clone(
        &self,
        reads: &AsArchivist<'_>,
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
        let proof = rejoins_with(reads, role, &old.cell_id).await?;
        // The conductor stored the clone's properties as msgpack of the YAML value.
        let properties = YamlProperties::try_from(old.dna_modifiers.properties.clone())
            .map_err(|e| anyhow!("clone properties: {e:?}"))?;
        let payload = CreateCloneCellPayload {
            role_name: role.to_string(),
            modifiers: DnaModifiersOpt::none()
                .with_network_seed(old.dna_modifiers.network_seed.clone())
                .with_properties(properties),
            membrane_proof: proof,
            name: Some(old.name.clone()),
        };
        let clone = self
            .conductor
            .clone()
            .create_clone_cell(&new.installed_app_id, payload)
            .await
            .map_err(|e| anyhow!("clone {role}: {e:?}"))?;
        new.cell_info
            .entry(role.to_string())
            .or_default()
            .push(CellInfo::Cloned(clone.clone()));
        Ok(clone.cell_id)
    }
}

/// Every cell of `app` with its role, chats and private projects first: a public project's booking
/// names a message in one, which nothing but its members' own cells can look up.
fn private_first(app: &AppInfo) -> Vec<(&str, &CellInfo)> {
    let mut cells: Vec<(&str, &CellInfo)> = Vec::new();
    for (role, of_role) in &app.cell_info {
        cells.extend(of_role.iter().map(|cell| (role.as_str(), cell)));
    }
    cells.sort_by_key(|(_, cell)| !matches!(cell, CellInfo::Cloned(_)));
    cells
}

pub(super) fn days_since(installed: Timestamp) -> i64 {
    (Timestamp::now().as_micros() - installed.as_micros()) / (24 * 60 * 60 * 1_000_000)
}
