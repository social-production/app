//! The seed's part of the Network page (ADR 0132): it says what it is once an hour (a seed
//! keeping everything, its hosted browser accounts and the data it holds) and sums every
//! node's note into the people index for `/index/network`.

use std::path::Path;

use archive::network::NodeNote;
use holochain::conductor::api::{AdminRequest, AdminResponse};

use super::archivist::{provisioned, AsArchivist};
use super::Node;

impl Node {
    /// Announce this seed (when `announce`) and refresh the network summary.
    pub async fn network_round(&self, happ: &Path, announce: bool) -> anyhow::Result<usize> {
        let app = self.archivist_app(happ).await?;
        let directory = provisioned(&app, "directory")?;
        let calls = AsArchivist {
            node: self,
            agent: app.agent_pub_key.clone(),
        };
        if announce {
            let note = NodeNote {
                kind: "seed".into(),
                storage: "everything".into(),
                version: self.happ_version.clone(),
                held_bytes: folder_bytes(&self.data_root),
                index: true,
                help: false,
                hosted: self.hosted_accounts().await.unwrap_or(0),
            };
            let _: serde::de::IgnoredAny = archive::Calls::call(
                &calls,
                &directory,
                "health",
                "announce_node",
                serde_json::to_string(&note)?,
            )
            .await?;
        }
        archive::network_round(&calls, &directory, self.people.network()).await
    }

    /// Browser accounts this seed hosts for the current hApp version.
    async fn hosted_accounts(&self) -> anyhow::Result<u32> {
        let AdminResponse::AppsListed(apps) = self
            .admin(AdminRequest::ListApps {
                status_filter: None,
            })
            .await?
        else {
            return Ok(0);
        };
        let suffix = format!("-{}", self.happ_version);
        let count = apps
            .iter()
            .filter(|a| a.installed_app_id.starts_with("person-"))
            .filter(|a| a.installed_app_id.ends_with(&suffix))
            .count();
        Ok(u32::try_from(count).unwrap_or(u32::MAX))
    }
}

/// Bytes in `dir` and below (files only; unreadable entries count as nothing).
pub(crate) fn folder_bytes(dir: &Path) -> u64 {
    let Ok(entries) = std::fs::read_dir(dir) else {
        return 0;
    };
    entries
        .flatten()
        .map(|entry| match entry.metadata() {
            Ok(meta) if meta.is_dir() => folder_bytes(&entry.path()),
            Ok(meta) => meta.len(),
            Err(_) => 0,
        })
        .sum()
}
