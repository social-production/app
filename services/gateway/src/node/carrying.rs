//! Everything public, carried across an integrity change by the seed's archivist for people who
//! never come back (ADR 0146). Hosted accounts move in `migrating.rs`.

use std::path::Path;

use archive::{can_move, carry_cell, everyone, left_behind, CellReport, Moving, Unmoved};
use holochain::conductor::api::{AdminRequest, AdminResponse, AppInfo, CellInfo};
use holochain_types::app::AppStatus;

use super::archivist::{provisioned, AsArchivist};
use super::migrating::days_since;
use super::Node;

impl Node {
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
            let directory = provisioned(&old, "directory")?;
            if !can_move(&calls, &directory).await? {
                // Nothing here comes along (ADR 0198). It stops, so that two networks don't run side
                // by side, and keeps its data until `remove_stale_apps`.
                self.admin(AdminRequest::DisableApp {
                    installed_app_id: old.installed_app_id.clone(),
                })
                .await?;
                continue;
            }
            let people = everyone(&calls, &directory).await;
            let commons = provisioned(&old, "project")?;
            let mut moving = Moving {
                leave: left_behind(&calls, &directory, &commons).await?,
                ..Moving::default()
            };
            let days = days_since(current.installed_at);
            for (role, cells) in &old.cell_info {
                for cell in cells {
                    let (from, to) = match cell {
                        CellInfo::Provisioned(c) => (c.cell_id.clone(), provisioned(&new, role)?),
                        CellInfo::Cloned(c) => {
                            let to = Box::pin(self.same_clone(&calls, &mut new, role, c)).await?;
                            (c.cell_id.clone(), to)
                        }
                        CellInfo::Stem(_) => continue,
                    };
                    moving.unmoved = Unmoved::now(role, days, true);
                    let carry = carry_cell(&calls, &from, &calls, &to, &people, &mut moving);
                    match Box::pin(carry).await {
                        Ok(theirs) => total.add(&theirs),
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
}
