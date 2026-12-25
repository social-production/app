//! Social Production patch (ADR 0194): what validators refused, for readers and for nodes that ask.

use super::reads::record_validity_to_status;
use super::{DhtStore, DhtStoreRead};
use crate::query::StateQueryResult;
use holo_hash::{ActionHash, AgentPubKey};
use holochain_data::kind::Dht;
use holochain_data::DbWrite;
use holochain_keystore::AgentPubKeyExt;
use holochain_types::op::action_to_op_types;
use holochain_types::warrant::WarrantOp;
use holochain_zome_types::op::ChainOpType;
use holochain_zome_types::prelude::{
    Action, EntryVisibility, RecordValidity, SignedActionHashed, ValidationStatus,
};
use holochain_zome_types::warrant::{ChainIntegrityWarrant, SignedWarrant, WarrantProof};
use std::collections::HashMap;
use std::sync::atomic::Ordering;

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

/// Whether `warrant` says that this very record is refused. A `ChainFork` names only the author: the
/// node that asked would take it (`rejected_op_has_warrant` in `holochain_cascade`), but can't check
/// the record by it, and doesn't hide anything for it.
fn proves(warrant: &SignedWarrant, refused: &SignedActionHashed) -> bool {
    let WarrantProof::ChainIntegrity(warrant) = &warrant.proof;
    matches!(warrant, ChainIntegrityWarrant::InvalidChainOp { action, .. }
        if &action.0 == refused.as_hash())
}

/// Whether `action`'s author sends out an op of `op_type` for it. A private entry has no public copy.
pub fn author_sends(action: &Action, op_type: ChainOpType) -> bool {
    let private = action.entry_visibility() == Some(&EntryVisibility::Private);
    action_to_op_types(action).contains(&op_type)
        && !(private && op_type == ChainOpType::CreateEntry)
}

impl DhtStore<DbWrite<Dht>> {
    /// Whether a node said a record is refused since this was last asked. Its warrant waits for this
    /// node's own check, which the caller starts, so that a made-up one hides an honest record for a
    /// moment only.
    pub fn take_must_check(&self) -> bool {
        self.must_check.swap(false, Ordering::Relaxed)
    }

    /// `warrants` that came with an answer, without those their author didn't sign. Upstream stores
    /// them unseen, and blocks whoever they name as their author once they turn out wrong.
    pub(super) async fn signed_warrants(&self, warrants: Vec<WarrantOp>) -> Vec<WarrantOp> {
        let mut signed = Vec::with_capacity(warrants.len());
        for op in warrants {
            let (author, warrant) = (op.author.clone(), op.warrant().clone());
            match author.verify_signature(op.signature(), warrant).await {
                Ok(true) => signed.push(op),
                other => tracing::warn!(?other, "Dropping a warrant its author didn't sign"),
            }
        }
        signed
    }

    /// The records here that `warrants` say are refused, and this node can check for itself.
    /// Validators never go by this: they read the ops, which stay as upstream has them.
    pub(super) async fn told_refused(
        &self,
        warrants: &[WarrantOp],
    ) -> StateQueryResult<Vec<SignedActionHashed>> {
        let mut told = Vec::new();
        for op in warrants {
            let WarrantProof::ChainIntegrity(ChainIntegrityWarrant::InvalidChainOp {
                action_author,
                action: (hash, _),
                chain_op_type,
                ..
            }) = &op.proof
            else {
                continue;
            };
            let read = self.as_read();
            if read.is_refused(hash).await? {
                continue;
            }
            if let Some(action) = read.retrieve_action(hash).await? {
                let of = action.action();
                if of.author() == action_author && author_sends(of, *chain_op_type) {
                    told.push(action);
                }
            }
        }
        Ok(told)
    }
}
