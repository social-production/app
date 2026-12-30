//! Browser accounts sleep when nobody has them open (ADR 0149, owner 15 Dec). Each hosted
//! account is a running app on the seed, costing memory and work whether its person uses it or
//! not. An open page says so every few minutes (`/session/alive`); an account not heard from for
//! `SLEEP_AFTER_MINUTES` is disabled. Nothing is deleted and its records stay on the network,
//! as with a closed phone app. The next sign-in, resume or `alive` enables it again.
//! Accounts with push on sleep too: senders also send each notice to the person's push relays
//! (ADR 0150), which wake the browser without the account running here.

use holo_hash::AgentPubKeyB64;
use holochain::conductor::api::AdminRequest;
use holochain::prelude::*;

use super::hosting::app_id;
use super::Node;
use crate::store::Store;

/// Held while an account moves to a new network (`migrating.rs`) and while idle ones are put to
/// sleep: a moving account has no open page either, and asleep it refuses its records.
pub(super) static STAY_AWAKE: tokio::sync::Mutex<()> = tokio::sync::Mutex::const_new(());

impl Node {
    /// Disable the apps of accounts nobody has had open for `minutes`; returns how many slept.
    pub async fn sleep_idle(&self, store: &Store, minutes: u32) -> anyhow::Result<usize> {
        let _nobody_moves = STAY_AWAKE.lock().await;
        let now = unix_now();
        // Whose is awake, asked once: most have slept for long, and there are many of them.
        let awake = self.conductor.list_enabled_apps().await;
        let awake = awake.map_err(|e| anyhow::anyhow!("enabled apps: {e:?}"))?;
        let mut slept = 0;
        for agent in store.idle_since(now - i64::from(minutes) * 60).await? {
            let Ok(key) = AgentPubKeyB64::from_b64_str(&agent) else {
                continue;
            };
            let id = app_id(&AgentPubKey::from(key), &self.happ_version);
            if awake.contains(&id) {
                self.admin(AdminRequest::DisableApp {
                    installed_app_id: id,
                })
                .await?;
                slept += 1;
            }
        }
        Ok(slept)
    }

    /// Enable a sleeping app again; `true` if it was asleep. Running apps are left alone.
    pub async fn wake(&self, id: &str) -> anyhow::Result<bool> {
        let Some(app) = self.find_app(id).await? else {
            return Ok(false);
        };
        if !matches!(app.status, AppStatus::Disabled(_)) {
            return Ok(false);
        }
        tracing::debug!(app = %id, "waking a sleeping account");
        self.admin(AdminRequest::EnableApp {
            installed_app_id: id.to_string(),
        })
        .await?;
        // It slept through any coordinator update since (`update_coordinators`).
        Box::pin(self.refresh_coordinators(&app, None)).await?;
        Ok(true)
    }
}

fn unix_now() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_or(0, |d| i64::try_from(d.as_secs()).unwrap_or(i64::MAX))
}
