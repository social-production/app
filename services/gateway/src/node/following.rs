//! The same account on a new version of the app (ADR 0131): its app here, before anything it wrote.

use std::path::Path;

use anyhow::anyhow;
use archive::{can_move, closed, introduce, joined_with, taken_away};
use holochain::conductor::api::{AdminRequest, AdminResponse, AppInfo};
use holochain::prelude::*;
use holochain_types::app::AppStatus;

use super::archivist::{provisioned, AsArchivist};
use super::hosting::{app_id, person_in};
use super::sleeping::STAY_AWAKE;
use super::Node;

/// How long somebody's page waits for the start to be done with an account.
const BUSY: std::time::Duration = std::time::Duration::from_secs(5);

impl Node {
    /// The same account's app on this hApp version: the same person, written by the same device,
    /// which joins with the pass it has (ADR 0175). Fails rather than join without it, as the
    /// device would then be a person of its own.
    pub(super) async fn same_account(&self, old: &AppInfo, happ: &Path) -> anyhow::Result<AppInfo> {
        // Their page may ask while the start gets to them.
        static ONE: tokio::sync::Mutex<()> = tokio::sync::Mutex::const_new(());
        let _one = ONE.lock().await;
        let person = person_in(&old.installed_app_id)
            .ok_or_else(|| anyhow!("{} names nobody", old.installed_app_id))?;
        let id = app_id(&person, &self.happ_version);
        if self.find_app(&id).await?.is_none() {
            let calls = AsArchivist {
                node: self,
                agent: old.agent_pub_key.clone(),
            };
            let directory = provisioned(old, "directory")?;
            let pass = joined_with(&calls, &directory).await?;
            self.install(&id, &old.agent_pub_key, happ, pass).await?;
            // What was written before ADR 0188 can't follow: they come with their name only.
            if !can_move(&calls, &directory).await? {
                let new = Box::pin(self.enable(&id)).await?;
                let here = provisioned(&new, "directory")?;
                if let Err(e) = introduce(&calls, &directory, &calls, &here, &person).await {
                    tracing::warn!(app = %id, error = %e, "a profile didn't come across");
                }
            }
        }
        Box::pin(self.enable(&id)).await
    }

    /// Whether an old app's account is left where it is until its person comes back: its records
    /// can't move, so bringing it here now would only make an empty one (ADR 0198).
    pub(super) async fn stays_behind(&self, old: &AppInfo) -> anyhow::Result<bool> {
        let calls = AsArchivist {
            node: self,
            agent: old.agent_pub_key.clone(),
        };
        Ok(!can_move(&calls, &provisioned(old, "directory")?).await?)
    }

    /// Someone opens their page after an update, before the start got to them: give them their
    /// account now, and what they wrote follows. `false`: there is no account of theirs here.
    pub async fn follow_update(&self, person: &AgentPubKey, happ: &Path) -> anyhow::Result<bool> {
        let AdminResponse::AppsListed(apps) = self
            .admin(AdminRequest::ListApps {
                status_filter: None,
            })
            .await?
        else {
            return Ok(false);
        };
        let mut theirs: Vec<AppInfo> = apps
            .into_iter()
            .filter(|a| person_in(&a.installed_app_id).as_ref() == Some(person))
            .collect();
        theirs.sort_by_key(|a| a.installed_at);
        let Some(newest) = theirs.pop() else {
            return Ok(false);
        };
        if newest.installed_app_id == app_id(person, &self.happ_version) {
            return Ok(true);
        }
        // The start may be busy moving somebody's records for minutes: they don't wait for that.
        let _awake = tokio::time::timeout(BUSY, STAY_AWAKE.lock()).await;
        let slept = matches!(newest.status, AppStatus::Disabled(_));
        let old = Box::pin(self.enable(&newest.installed_app_id)).await?;
        let done = Box::pin(self.brought(&old, person, happ)).await;
        if slept {
            self.admin(AdminRequest::DisableApp {
                installed_app_id: old.installed_app_id,
            })
            .await?;
        }
        done
    }

    async fn brought(
        &self,
        old: &AppInfo,
        person: &AgentPubKey,
        happ: &Path,
    ) -> anyhow::Result<bool> {
        let calls = AsArchivist {
            node: self,
            agent: old.agent_pub_key.clone(),
        };
        // A closed account doesn't open again by itself (ADR 0133), nor a copy its person took away.
        let directory = provisioned(old, "directory")?;
        let device = &old.agent_pub_key;
        if closed(&calls, &directory, person).await?
            || taken_away(&calls, &directory, person, device).await?
        {
            return Ok(false);
        }
        Box::pin(self.same_account(old, happ)).await?;
        Ok(true)
    }
}
