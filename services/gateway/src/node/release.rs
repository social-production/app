//! What happens when a new hApp is deployed (ADR 0028, ADR 0029): apps of other integrity
//! versions are removed (a new network), and coordinator-only changes are swapped into running
//! cells. Reinstalling instead would re-run genesis on an existing chain.

use holochain::conductor::api::{AdminRequest, AdminResponse, AppInfo, CellInfo};
use holochain::prelude::{DnaHash, Timestamp};
use holochain_types::app::{AppStatus, CoordinatorSource, UpdateCoordinatorsPayload};

use super::hosting::person_in;
use super::Node;

impl Node {
    /// Remove apps of other hApp versions (old networks). A person's old app stays for 30 days
    /// after their app on this version was installed, so `migrate_hosted` can move their
    /// records and nothing is lost if a move has to be tried again (ADR 0131).
    pub async fn remove_stale_apps(&self) -> anyhow::Result<usize> {
        let AdminResponse::AppsListed(apps) = self
            .admin(AdminRequest::ListApps {
                status_filter: None,
            })
            .await?
        else {
            return Ok(0);
        };
        let suffix = format!("-{}", self.happ_version);
        let now = Timestamp::now();
        // When each person's app on this version was installed.
        let current: std::collections::HashMap<_, _> = apps
            .iter()
            .filter(|a| a.installed_app_id.ends_with(&suffix))
            .filter_map(|a| Some((person_in(&a.installed_app_id)?, a.installed_at)))
            .collect();
        let archivist = format!("archivist-{}", self.happ_version);
        let current_archivist = apps
            .iter()
            .find(|a| a.installed_app_id == archivist)
            .map(|a| a.installed_at);
        let mut removed = 0;
        for app in apps {
            let id = app.installed_app_id;
            let old = !id.ends_with(&suffix);
            let person_done = person_in(&id)
                .and_then(|person| current.get(&person))
                .is_some_and(|at| kept_long_enough(*at, now));
            // The old archivist stays as long as a person's old app, to carry public records.
            let archivist_done = id.starts_with("archivist-")
                && current_archivist.is_some_and(|at| kept_long_enough(at, now));
            let stale = old && (person_done || archivist_done);
            if stale || id == "sp-demo" || id.starts_with("warmup-") {
                self.admin(AdminRequest::UninstallApp {
                    installed_app_id: id,
                    force: true,
                })
                .await?;
                removed += 1;
            }
        }
        Ok(removed)
    }

    /// Installed apps, enabled apps and their cells, for `/readyz` (ADR 0064).
    pub async fn cell_counts(&self) -> anyhow::Result<serde_json::Value> {
        let AdminResponse::AppsListed(apps) = self
            .admin(AdminRequest::ListApps {
                status_filter: None,
            })
            .await?
        else {
            return Ok(serde_json::Value::Null);
        };
        let enabled = apps
            .iter()
            .filter(|a| matches!(a.status, AppStatus::Enabled))
            .count();
        let cells: usize = apps
            .iter()
            .map(|a| a.cell_info.values().map(Vec::len).sum::<usize>())
            .sum();
        // Each role's base DNA: a desktop meets this node only if its hashes match (STATUS.md).
        let mut dnas = std::collections::BTreeMap::new();
        for app in &apps {
            for (role, infos) in &app.cell_info {
                for info in infos {
                    if let CellInfo::Provisioned(cell) = info {
                        let hash = holo_hash::DnaHashB64::from(cell.cell_id.dna_hash().clone());
                        dnas.entry(role.clone()).or_insert_with(|| hash.to_string());
                    }
                }
            }
        }
        Ok(serde_json::json!({
            "apps": apps.len(), "enabled": enabled, "cells": cells,
            "queues": super::queues::queues(&dnas), "dnas": dnas
        }))
    }

    /// Give every running cell of this hApp version the bundle's coordinators; returns how many
    /// cells were updated. Holochain 0.7 keeps a ribosome per cell, not per DNA, so each cell is
    /// updated on its own (ADR 0063). A sleeping account's cells don't run, so they get theirs
    /// when it wakes (`wake`); one account that fails is logged and the rest still updated:
    /// one sleeping account used to stop the update for everyone after it (2026-12-22).
    pub async fn update_coordinators(&self) -> anyhow::Result<usize> {
        let AdminResponse::AppsListed(apps) = self
            .admin(AdminRequest::ListApps {
                status_filter: None,
            })
            .await?
        else {
            return Ok(0);
        };
        let mut updated = 0;
        for app in apps.iter().filter(|a| {
            a.installed_app_id.ends_with(&self.happ_version)
                && matches!(a.status, AppStatus::Enabled)
        }) {
            match self.refresh_coordinators(app, None).await {
                Ok(n) => updated += n,
                Err(error) => {
                    tracing::warn!(app = %app.installed_app_id, %error, "coordinator update skipped");
                }
            }
        }
        Ok(updated)
    }

    /// Give one app's cells (only those of `dnas`, when given) the bundle's coordinators. A
    /// DNA whose integrity is unchanged keeps its hash, so a newly installed or cloned cell can
    /// start with the coordinator the conductor stored before (ADR 0063).
    pub async fn refresh_coordinators(
        &self,
        app: &AppInfo,
        dnas: Option<&[DnaHash]>,
    ) -> anyhow::Result<usize> {
        let mut updated = 0;
        for (role, cells) in &app.cell_info {
            let Some(bundle) = self.coordinators.get(role.as_str()) else {
                continue;
            };
            for cell in cells {
                let cell_id = match cell {
                    CellInfo::Provisioned(c) => c.cell_id.clone(),
                    CellInfo::Cloned(c) => c.cell_id.clone(),
                    CellInfo::Stem(_) => continue,
                };
                if dnas.is_some_and(|d| !d.contains(cell_id.dna_hash())) {
                    continue;
                }
                let payload = UpdateCoordinatorsPayload {
                    cell_id,
                    source: CoordinatorSource::Bundle(Box::new(bundle.clone())),
                };
                self.admin(AdminRequest::UpdateCoordinators(Box::new(payload)))
                    .await?;
                updated += 1;
            }
        }
        Ok(updated)
    }
}

/// How long a person's old app is kept beside their new one (ADR 0131).
const KEEP_OLD_MICROS: i64 = 30 * 24 * 60 * 60 * 1_000_000;

fn kept_long_enough(new_installed: Timestamp, now: Timestamp) -> bool {
    now.as_micros() - new_installed.as_micros() >= KEEP_OLD_MICROS
}

#[cfg(test)]
mod tests {
    use super::{kept_long_enough, Timestamp, KEEP_OLD_MICROS};

    #[test]
    fn old_apps_stay_thirty_days_after_the_new_one() {
        let at = Timestamp::from_micros(1_000);
        let day = KEEP_OLD_MICROS / 30;
        assert!(!kept_long_enough(
            at,
            Timestamp::from_micros(1_000 + 29 * day)
        ));
        assert!(kept_long_enough(
            at,
            Timestamp::from_micros(1_000 + 30 * day)
        ));
    }
}
