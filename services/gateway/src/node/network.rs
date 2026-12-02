//! The seed's part of the Network page (ADR 0132): it says what it is once an hour (a seed
//! keeping everything, its hosted browser accounts and the data it holds) and sums every
//! node's note into the people index for `/index/network`.

use std::path::Path;

use archive::network::NodeNote;
use holochain::conductor::api::{AdminRequest, AdminResponse, CellInfo};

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
            let (hosted, dnas) = self.current_apps().await.unwrap_or_default();
            let note = NodeNote {
                kind: "seed".into(),
                storage: "everything".into(),
                version: env!("CARGO_PKG_VERSION").into(),
                held_bytes: archive::network_bytes(&self.data_root, &dnas),
                index: true,
                help: false,
                hosted,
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

    /// Browser accounts this seed hosts for the current hApp version, and the DNAs (spaces and
    /// chats included) of every app of that version: the networks it is in now.
    async fn current_apps(&self) -> anyhow::Result<(u32, Vec<String>)> {
        let AdminResponse::AppsListed(apps) = self
            .admin(AdminRequest::ListApps {
                status_filter: None,
            })
            .await?
        else {
            return Ok((0, Vec::new()));
        };
        let suffix = format!("-{}", self.happ_version);
        let current: Vec<_> = apps
            .iter()
            .filter(|a| a.installed_app_id.ends_with(&suffix))
            .collect();
        let hosted = current
            .iter()
            .filter(|a| a.installed_app_id.starts_with("person-"))
            .count();
        let dnas = current
            .iter()
            .flat_map(|a| a.cell_info.values().flatten())
            .filter_map(|c| match c {
                CellInfo::Provisioned(c) => Some(c.cell_id.dna_hash().to_string()),
                CellInfo::Cloned(c) => Some(c.cell_id.dna_hash().to_string()),
                CellInfo::Stem(_) => None,
            })
            .collect();
        Ok((u32::try_from(hosted).unwrap_or(u32::MAX), dnas))
    }
}
