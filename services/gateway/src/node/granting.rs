//! Letting a browser's own signing key into a person's cells (docs/IDENTITY.md).

use std::collections::BTreeSet;

use holochain::conductor::api::{AdminRequest, AppInfo, CellInfo};
use holochain::prelude::*;
use rand::RngCore;

use super::Node;

#[derive(Debug)]
pub struct Session {
    pub token: Vec<u8>,
    pub cap_secret: Vec<u8>,
    pub cells: Vec<CellId>,
}

impl Node {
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
        let cells = Box::pin(self.grant(&cells, signing_key, cap_secret, &[])).await?;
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
            // One project or chat cell that will not run must not lock the person out of the
            // rest: skip it and sign in with the others. A `required` (provisioned) cell is
            // never skipped: a deactivated account's directory chain is closed and refuses the
            // grant, which is what keeps it signed out (ADR 0088).
            match Box::pin(self.grant_one(cell_id, signing_key, secret)).await {
                Ok(()) => granted.push(cell_id.clone()),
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

    /// One grant is a write to the cell's chain, refused when another lands first; a cell just made
    /// is busy writing who it is. Nothing was written then, so it is safe to ask again.
    async fn grant_one(
        &self,
        cell_id: &CellId,
        signing_key: &AgentPubKey,
        secret: CapSecret,
    ) -> anyhow::Result<()> {
        let mut tries = 0;
        loop {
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
            let request =
                AdminRequest::GrantZomeCallCapability(Box::new(GrantZomeCallCapabilityPayload {
                    cell_id: cell_id.clone(),
                    cap_grant,
                }));
            match self.admin(request).await {
                Ok(_) => return Ok(()),
                Err(e) if tries < 5 && e.to_string().contains("head has moved") => {
                    tries += 1;
                    tokio::time::sleep(std::time::Duration::from_millis(200 * tries)).await;
                }
                Err(e) => return Err(e),
            }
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
