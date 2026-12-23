//! Hosted agents (docs/IDENTITY.md): one installed app per person, and per-device
//! sessions where the browser's own signing key is granted access to that person's cells.

use std::collections::BTreeSet;
use std::path::Path;

use anyhow::anyhow;
use holo_hash::AgentPubKeyB64;
use holochain::conductor::api::{AdminRequest, AdminResponse, AppInfo, CellInfo};
use holochain::prelude::*;
use rand::RngCore;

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

#[derive(Debug)]
pub struct Session {
    pub token: Vec<u8>,
    pub cap_secret: Vec<u8>,
    pub cells: Vec<CellId>,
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

    /// Grant `signing_key` every zome function on every cell of the person's app.
    pub async fn open_session(
        &self,
        app: &AppInfo,
        signing_key: AgentPubKey,
    ) -> anyhow::Result<Session> {
        let mut secret_bytes = [0_u8; CAP_SECRET_BYTES];
        rand::thread_rng().fill_bytes(&mut secret_bytes);
        let cells = self
            .grant(
                &cell_ids(app),
                &signing_key,
                secret_bytes.into(),
                &provisioned_ids(app),
            )
            .await?;
        let token = self.app_token(&app.installed_app_id).await?;
        Ok(Session {
            token,
            cap_secret: secret_bytes.to_vec(),
            cells,
        })
    }

    /// Extend a device's session to cells created since (joined or created projects).
    /// Only cells of the person's own app whose DNA is listed are granted.
    pub async fn grant_new_cells(
        &self,
        app: &AppInfo,
        signing_key: &AgentPubKey,
        cap_secret: CapSecret,
        dna_hashes: &[DnaHash],
    ) -> anyhow::Result<usize> {
        let cells: Vec<CellId> = cell_ids(app)
            .into_iter()
            .filter(|c| dna_hashes.contains(c.dna_hash()))
            .collect();
        let cells = self.grant(&cells, signing_key, cap_secret, &[]).await?;
        // New clones (projects, chats) start from the stored coordinator too (ADR 0063).
        Box::pin(self.refresh_coordinators(app, Some(dna_hashes))).await?;
        Ok(cells.len())
    }

    async fn grant(
        &self,
        cells: &[CellId],
        signing_key: &AgentPubKey,
        secret: CapSecret,
        required: &[CellId],
    ) -> anyhow::Result<Vec<CellId>> {
        let mut granted = Vec::with_capacity(cells.len());
        let mut failure = None;
        for cell_id in cells {
            let cap_grant = GrantZomeCallCapabilityGrant {
                tag: "device-session".into(),
                constraint: GrantConstraint::Assigned {
                    secret,
                    assignees: BTreeSet::from([signing_key.clone()]),
                },
                grant: ZomeCallGrant {
                    functions: GrantedFunctions::All,
                },
            };
            let payload = GrantZomeCallCapabilityPayload {
                cell_id: cell_id.clone(),
                cap_grant,
            };
            // One project or chat cell that will not run must not lock the person out of the
            // rest: skip it and sign in with the others. A `required` (provisioned) cell is
            // never skipped: a deactivated account's directory chain is closed and refuses the
            // grant, which is what keeps it signed out (ADR 0088).
            match self
                .admin(AdminRequest::GrantZomeCallCapability(Box::new(payload)))
                .await
            {
                Ok(_) => granted.push(cell_id.clone()),
                Err(e) if required.contains(cell_id) => return Err(e),
                Err(e) => {
                    tracing::warn!(cell = ?cell_id, error = %e, "skipped a cell that would not take a grant");
                    failure = Some(e);
                }
            }
        }
        match failure {
            Some(e) if granted.is_empty() => Err(e),
            _ => Ok(granted),
        }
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

fn cell_ids(app: &AppInfo) -> Vec<CellId> {
    app.cell_info
        .values()
        .flatten()
        .filter_map(|cell| match cell {
            CellInfo::Provisioned(c) => Some(c.cell_id.clone()),
            CellInfo::Cloned(c) if c.enabled => Some(c.cell_id.clone()),
            // Not yet materialised (deferred memproofs), or a clone switched off.
            CellInfo::Cloned(_) | CellInfo::Stem(_) => None,
        })
        .collect()
}

fn provisioned_ids(app: &AppInfo) -> Vec<CellId> {
    app.cell_info
        .values()
        .flatten()
        .filter_map(|cell| match cell {
            CellInfo::Provisioned(c) => Some(c.cell_id.clone()),
            _ => None,
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::{app_id, happ_version};
    use holochain::prelude::AgentPubKey;

    #[test]
    fn app_ids_change_with_the_happ() {
        let agent = AgentPubKey::from_raw_32(vec![7; 32]);
        let (v1, v2) = (happ_version(b"one"), happ_version(b"two"));
        assert_eq!(v1.len(), 8);
        assert_ne!(app_id(&agent, &v1), app_id(&agent, &v2));
        assert!(app_id(&agent, &v1).starts_with("person-uhCAk"));
    }
}
