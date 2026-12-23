//! Installing a person's app and bringing it to Enabled. A copy here is a device of its own (ADR
//! 0175), so there is no chain to restore first: what the person has is on the network.

use std::path::Path;
use std::time::Duration;

use anyhow::anyhow;
use holochain::conductor::api::{AdminRequest, AppInfo};
use holochain::prelude::*;
use holochain_types::app::{AppBundleSource, AppStatus, InstallAppPayload, RoleSettings};

use super::Node;

/// Longest a new app may take to be ready.
const READY_WAIT: Duration = Duration::from_mins(1);
const POLL: Duration = Duration::from_millis(500);

impl Node {
    /// Wait until app `id` is ready, enabling it if it was switched off (ADR 0149).
    pub(super) async fn enable(&self, id: &str) -> anyhow::Result<AppInfo> {
        let started = tokio::time::Instant::now();
        loop {
            let app = self
                .find_app(id)
                .await?
                .ok_or_else(|| anyhow!("app {id} missing after install"))?;
            match &app.status {
                AppStatus::Enabled => return Ok(app),
                AppStatus::Disabled(_) => {
                    self.admin(AdminRequest::EnableApp {
                        installed_app_id: id.to_string(),
                    })
                    .await?;
                }
                other if started.elapsed() > READY_WAIT => {
                    return Err(anyhow!("app {id} isn't ready: {other:?}"));
                }
                _ => tokio::time::sleep(POLL).await,
            }
        }
    }

    /// Install the hApp for `agent`; every role joins with `proof` when there is one.
    pub(super) async fn install(
        &self,
        id: &str,
        agent: &AgentPubKey,
        happ: &Path,
        proof: Option<MembraneProof>,
    ) -> anyhow::Result<()> {
        let roles_settings = proof.map(|proof| {
            ROLES
                .iter()
                .map(|role| {
                    let settings = RoleSettings::Provisioned {
                        membrane_proof: Some(proof.clone()),
                        modifiers: None,
                        init_properties: None,
                    };
                    ((*role).to_string(), settings)
                })
                .collect()
        });
        let payload = InstallAppPayload {
            source: AppBundleSource::Path(happ.to_path_buf()),
            agent_key: Some(agent.clone()),
            installed_app_id: Some(id.to_string()),
            network_seed: None,
            roles_settings,
            ignore_genesis_failure: false,
            restore_from_dht: false,
        };
        self.admin(AdminRequest::InstallApp(Box::new(payload)))
            .await
            .map(|_| ())
    }
}

/// The hApp's roles (`happ/happ.yaml`).
const ROLES: [&str; 3] = ["directory", "project", "conversation"];
