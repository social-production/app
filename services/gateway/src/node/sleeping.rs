//! Browser accounts sleep when nobody has them open (ADR 0149, owner 15 Dec). Each hosted
//! account is a running app on the seed, costing memory and work whether its person uses it or
//! not. An open page says so every few minutes (`/session/alive`); an account not heard from for
//! `SLEEP_AFTER_MINUTES` is disabled. Nothing is deleted and its records stay on the network,
//! as with a closed phone app. The next sign-in, resume or `alive` enables it again.
//! Accounts with push on stay awake (the seed hears their notices for them) until
//! `PUSH_SLEEP_AFTER_DAYS` without an open page.

use holo_hash::AgentPubKeyB64;
use holochain::conductor::api::AdminRequest;
use holochain::prelude::*;

use super::hosting::app_id;
use super::Node;
use crate::store::Store;

impl Node {
    /// Disable the apps of accounts nobody has had open for `minutes` (or `push_days`, for
    /// accounts with push on); returns how many went to sleep.
    pub async fn sleep_idle(
        &self,
        store: &Store,
        minutes: u32,
        push_days: u32,
    ) -> anyhow::Result<usize> {
        let now = unix_now();
        let push_cutoff = now - i64::from(push_days) * 24 * 3600;
        let pushers = store.push_agents().await?;
        let push_idle: std::collections::HashSet<String> =
            store.idle_since(push_cutoff).await?.into_iter().collect();
        let mut slept = 0;
        for agent in store.idle_since(now - i64::from(minutes) * 60).await? {
            if pushers.contains(&agent) && !push_idle.contains(&agent) {
                continue;
            }
            let Ok(key) = AgentPubKeyB64::from_b64_str(&agent) else {
                continue;
            };
            let id = app_id(&AgentPubKey::from(key), &self.happ_version);
            let Some(app) = self.find_app(&id).await? else {
                continue;
            };
            if matches!(app.status, AppStatus::Enabled) {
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
        Ok(true)
    }
}

fn unix_now() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_or(0, |d| i64::try_from(d.as_secs()).unwrap_or(i64::MAX))
}
