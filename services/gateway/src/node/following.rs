//! The same account on a new version of the app (ADR 0131): its app here, before anything it wrote.

use std::path::Path;

use anyhow::anyhow;
use archive::joined_with;
use holochain::conductor::api::{AdminRequest, AdminResponse, AppInfo};
use holochain::prelude::*;

use super::archivist::{provisioned, AsArchivist};
use super::hosting::{app_id, person_in};
use super::Node;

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
            let pass = joined_with(&calls, &provisioned(old, "directory")?).await?;
            self.install(&id, &old.agent_pub_key, happ, pass).await?;
        }
        Box::pin(self.enable(&id)).await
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
        let old = Box::pin(self.enable(&newest.installed_app_id)).await?;
        Box::pin(self.same_account(&old, happ)).await?;
        Ok(true)
    }
}
