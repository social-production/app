//! Bringing a person's app to Enabled, including a phrase restore (ADR 0035). A restore runs
//! in the background in the conductor; the app can't be enabled until it settles. A log-in
//! never starts a fresh chain in place of one it is restoring (ADR 0128): a second chain under
//! the same key is a fork, which the network warrants and which then can never be restored.
//! Past `RESTORE_WAIT` the request answers "still on its way" and the restore carries on; the
//! next try picks it up.

use std::path::Path;
use std::time::Duration;

use anyhow::anyhow;
use holochain::conductor::api::{AdminRequest, AppInfo};
use holochain::prelude::*;
use holochain_types::app::{AppBundleSource, AppStatus, InstallAppPayload};

use super::Node;

/// Why a restore hasn't given the person their app yet (ADR 0128).
#[derive(Debug)]
pub enum RestoreHold {
    /// The history is still on its way; the restore carries on in the background.
    Waiting,
    /// The network holds proof that the chain forked: it can't be restored.
    Unrecoverable(String),
}

impl std::fmt::Display for RestoreHold {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::Waiting => f.write_str("the account's history is still on its way"),
            Self::Unrecoverable(why) => write!(f, "the account can't be restored: {why}"),
        }
    }
}

impl std::error::Error for RestoreHold {}

/// How long one request waits for a restore before answering "still on its way".
const RESTORE_WAIT: Duration = Duration::from_secs(60);
const POLL: Duration = Duration::from_millis(500);

impl Node {
    /// Install (restoring from the network when asked), wait for any restore, and enable.
    pub(super) async fn install_and_enable(
        &self,
        id: &str,
        agent: &AgentPubKey,
        happ: &Path,
        restore: bool,
    ) -> anyhow::Result<AppInfo> {
        if self.find_app(id).await?.is_none() {
            self.install(id, agent, happ, restore).await?;
        }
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
                AppStatus::AwaitingRestore if started.elapsed() < RESTORE_WAIT => {
                    tokio::time::sleep(POLL).await;
                }
                AppStatus::AwaitingRestore => return Err(RestoreHold::Waiting.into()),
                AppStatus::Unrecoverable(_, reason) => {
                    let why = format!("{reason:?}");
                    tracing::warn!(app = %id, %why, "restore failed for good");
                    // Leave nothing half-installed: a later log-in asks again from scratch.
                    self.admin(AdminRequest::UninstallApp {
                        installed_app_id: id.to_string(),
                        force: true,
                    })
                    .await?;
                    return Err(RestoreHold::Unrecoverable(why).into());
                }
                AppStatus::AwaitingMemproofs => {
                    return Err(anyhow!("app {id} is waiting for membrane proofs"))
                }
            }
        }
    }

    async fn install(
        &self,
        id: &str,
        agent: &AgentPubKey,
        happ: &Path,
        restore: bool,
    ) -> anyhow::Result<()> {
        let payload = InstallAppPayload {
            source: AppBundleSource::Path(happ.to_path_buf()),
            agent_key: Some(agent.clone()),
            installed_app_id: Some(id.to_string()),
            network_seed: None,
            roles_settings: None,
            ignore_genesis_failure: false,
            restore_from_dht: restore,
        };
        self.admin(AdminRequest::InstallApp(Box::new(payload)))
            .await
            .map(|_| ())
    }
}
