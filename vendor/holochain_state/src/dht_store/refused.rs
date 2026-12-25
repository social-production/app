//! Social Production patch (ADR 0194): what validators refused, for readers and for nodes that ask.

use super::reads::record_validity_to_status;
use super::DhtStoreRead;
use crate::query::StateQueryResult;
use holo_hash::{ActionHash, AgentPubKey};
use holochain_zome_types::prelude::{RecordValidity, SignedActionHashed, ValidationStatus};
use holochain_zome_types::warrant::{ChainIntegrityWarrant, SignedWarrant, WarrantProof};
use std::collections::HashMap;

impl DhtStoreRead {
    /// Whether validators refused the record at `hash`. A record nobody judged yet is not refused.
    pub async fn is_refused(&self, hash: &ActionHash) -> StateQueryResult<bool> {
        Ok(self.db().is_refused(hash).await?)
    }

    /// `rows` with their verdicts, for a node that asked, without what was refused but has no
    /// warrant here yet. The asking node drops an answer with one unproven refusal in it whole
    /// (`rejected_without_warrant` in `holochain_cascade`), the valid records too.
    pub(super) async fn with_proof(
        &self,
        rows: Vec<(SignedActionHashed, RecordValidity)>,
    ) -> StateQueryResult<Vec<(SignedActionHashed, ValidationStatus)>> {
        let mut held: HashMap<AgentPubKey, Vec<SignedWarrant>> = HashMap::new();
        let mut out = Vec::with_capacity(rows.len());
        for (action, validity) in rows {
            if validity == RecordValidity::Rejected {
                let author = &action.hashed.content.header.author;
                if !held.contains_key(author) {
                    let warrants = self.get_warrants_by_warrantee(author.clone()).await?;
                    held.insert(author.clone(), warrants);
                }
                if !held[author].iter().any(|w| proves(w, &action)) {
                    continue;
                }
            }
            out.push((action, record_validity_to_status(validity)));
        }
        Ok(out)
    }
}

/// As `rejected_op_has_warrant` in `holochain_cascade` decides it.
fn proves(warrant: &SignedWarrant, refused: &SignedActionHashed) -> bool {
    let WarrantProof::ChainIntegrity(warrant) = &warrant.proof;
    match warrant {
        ChainIntegrityWarrant::InvalidChainOp { action, .. } => &action.0 == refused.as_hash(),
        ChainIntegrityWarrant::ChainFork { chain_author, .. } => {
            chain_author == &refused.hashed.content.header.author
        }
    }
}
