//! Hosted agents (docs/IDENTITY.md): one installed app per person, and per-device
//! sessions where the browser's own signing key is granted access to that person's cells.

use std::path::Path;

use anyhow::anyhow;
use holo_hash::AgentPubKeyB64;
use holochain::conductor::api::{AdminRequest, AdminResponse, AppInfo};
use holochain::prelude::*;

use super::Node;

/// Installed-app id for a person's hosted agent on this hApp version. A new hApp (e.g. new
/// founders: a new directory DNA, so a new network) gets new app ids; old ones are removed at
/// start and people sign in again with their words (ADR 0028).
pub fn app_id(agent: &AgentPubKey, happ_version: &str) -> String {
    format!(
        "person-{}-{happ_version}",
        AgentPubKeyB64::from(agent.clone())
    )
}

/// The person an app id names, on whichever hApp version. The app's own key is only their device
/// here (ADR 0175).
pub(super) fn person_in(id: &str) -> Option<AgentPubKey> {
    let (person, _version) = id.strip_prefix("person-")?.rsplit_once('-')?;
    AgentPubKeyB64::from_b64_str(person).ok().map(Into::into)
}

/// Short, stable version: the first 8 hex chars of the sha256 of `bytes` (see `bundle::read`).
pub fn happ_version(bytes: &[u8]) -> String {
    use sha2::Digest;
    crate::hex::encode(&sha2::Sha256::digest(bytes)[..4])
}

/// This node has no copy of the account, and only the words can start one.
#[derive(Debug)]
pub struct NeedsWords;

impl std::fmt::Display for NeedsWords {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str("this account isn't on this node; its recovery phrase starts it")
    }
}

impl std::error::Error for NeedsWords {}

/// The keystore tag of the key this node's copy of a person's account writes with (short, as the
/// entry list is one message: ADR 0034).
fn device_tag(person: &AgentPubKey, nth: usize) -> String {
    use sha2::Digest;
    let digest = sha2::Sha256::digest(person.get_raw_39());
    let hash = crate::hex::encode(&digest[..12]);
    if nth == 0 {
        format!("d-{hash}")
    } else {
        format!("d-{hash}-{nth}")
    }
}

/// How a person's copy of their account may start here (ADR 0175).
#[derive(Debug)]
pub enum Start {
    /// Their words, which aren't kept.
    Words(account::Seed),
    /// What one of their devices signed for this server's key (`account::let_in` checked it).
    Pass(Vec<u8>),
}

impl Node {
    /// The person's app here, enabled. The first time it is installed under a key of its own, with
    /// the pass the person's words sign for it (ADR 0175): this copy is one more of their devices,
    /// with its own chain. `start` is needed only then. A copy its person took away starts over
    /// under another key.
    pub async fn ensure_hosted(
        &self,
        person: &AgentPubKey,
        happ: &Path,
        start: Option<&Start>,
    ) -> anyhow::Result<AppInfo> {
        let id = app_id(person, &self.happ_version);
        let mut here = self.find_app(&id).await?;
        // Right after a reset it is still on the old network, with their name (ADR 0198).
        if here.is_none() && Box::pin(self.follow_update(person, happ)).await? {
            here = self.find_app(&id).await?;
        }
        if start.is_some() && here.is_some() {
            let device = Box::pin(self.device_key(person, happ)).await?;
            if here.as_ref().is_some_and(|app| app.agent_pub_key != device) {
                self.retire_hosted(person).await?;
                here = None;
            }
        }
        if here.is_none() {
            let device = Box::pin(self.device_key(person, happ)).await?;
            let proof = match start.ok_or(NeedsWords)? {
                Start::Words(words) => {
                    self.import_seed(&account::letterbox_seed(words, account::FIRST_TURN))
                        .await?;
                    account::joining(words, &device)?
                }
                Start::Pass(joining) => account::proof_from(joining),
            };
            self.install(&id, &device, happ, Some(proof)).await?;
        }
        let app = Box::pin(self.enable(&id)).await?;
        // A cell installed after startup may carry a stale coordinator (ADR 0063).
        Box::pin(self.refresh_coordinators(&app, None)).await?;
        Ok(app)
    }

    /// The key this node writes with for `person`: the first of theirs that wasn't taken away.
    pub async fn device_key(
        &self,
        person: &AgentPubKey,
        happ: &Path,
    ) -> anyhow::Result<AgentPubKey> {
        let gone = Box::pin(self.removed(person, happ)).await?;
        for nth in 0..=gone.len() {
            let key = self.node_key(&device_tag(person, nth)).await?;
            if !gone.contains(&key) {
                return Ok(key);
            }
        }
        Err(anyhow!("no key left for a new copy"))
    }

    /// Single-use, short-lived token to open an app websocket for this app.
    pub async fn app_token(&self, installed_app_id: &str) -> anyhow::Result<Vec<u8>> {
        let request = AdminRequest::IssueAppAuthenticationToken(
            holochain::conductor::api::IssueAppAuthenticationTokenPayload {
                installed_app_id: installed_app_id.to_string(),
                expiry_seconds: 60,
                single_use: true,
            },
        );
        match self.admin(request).await? {
            AdminResponse::AppAuthenticationTokenIssued(issued) => Ok(issued.token),
            other => Err(anyhow!("unexpected token response: {other:?}")),
        }
    }

    /// Remove the person's hosted app. Returns whether there was one.
    pub async fn retire_hosted(&self, agent: &AgentPubKey) -> anyhow::Result<bool> {
        let id = app_id(agent, &self.happ_version);
        if self.find_app(&id).await?.is_none() {
            return Ok(false);
        }
        self.admin(AdminRequest::UninstallApp {
            installed_app_id: id,
            force: true,
        })
        .await?;
        Ok(true)
    }

    /// Remove the person's app of every version: one kept after an update (`release.rs`) would
    /// bring the account back at the next start.
    pub async fn forget_hosted(&self, person: &AgentPubKey) -> anyhow::Result<bool> {
        let request = AdminRequest::ListApps {
            status_filter: None,
        };
        if let AdminResponse::AppsListed(apps) = self.admin(request).await? {
            let suffix = format!("-{}", self.happ_version);
            for app in apps {
                let id = app.installed_app_id;
                if !id.ends_with(&suffix) && person_in(&id).as_ref() == Some(person) {
                    self.admin(AdminRequest::UninstallApp {
                        installed_app_id: id,
                        force: true,
                    })
                    .await?;
                }
            }
        }
        self.retire_hosted(person).await
    }

    pub async fn find_app(&self, id: &str) -> anyhow::Result<Option<AppInfo>> {
        match self
            .admin(AdminRequest::ListApps {
                status_filter: None,
            })
            .await?
        {
            AdminResponse::AppsListed(apps) => {
                Ok(apps.into_iter().find(|a| a.installed_app_id == id))
            }
            other => Err(anyhow!("unexpected list response: {other:?}")),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{app_id, happ_version, person_in};
    use holochain::prelude::AgentPubKey;

    #[test]
    fn app_ids_change_with_the_happ() {
        let agent = AgentPubKey::from_raw_32(vec![7; 32]);
        let (v1, v2) = (happ_version(b"one"), happ_version(b"two"));
        assert_eq!(v1.len(), 8);
        assert_ne!(app_id(&agent, &v1), app_id(&agent, &v2));
        assert!(app_id(&agent, &v1).starts_with("person-uhCAk"));
    }

    #[test]
    fn an_app_id_names_its_person() {
        // Keys are written with `-` too, which also stands before the version.
        for n in 0..=u8::MAX {
            let person = AgentPubKey::from_raw_32(vec![n; 32]);
            let id = app_id(&person, &happ_version(&[n]));
            assert_eq!(person_in(&id), Some(person));
        }
        assert_eq!(person_in("archivist-0123abcd"), None);
    }
}
