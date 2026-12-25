//! Social Production patch (ADR 0194): what validators refused, for readers and for nodes that ask.

use super::reads::record_validity_to_status;
use super::{DhtStore, DhtStoreRead};
use crate::mutations::StateMutationResult;
use crate::query::StateQueryResult;
use holo_hash::{ActionHash, AgentPubKey};
use holochain_data::kind::Dht;
use holochain_data::{DbWrite, TxWrite};
use holochain_keystore::AgentPubKeyExt;
use holochain_types::op::{action_to_op_types, ChainOpUniqueForm};
use holochain_types::warrant::WarrantOp;
use holochain_zome_types::op::ChainOpType;
use holochain_zome_types::prelude::{
    Action, ActionData, EntryVisibility, RecordValidity, SignedActionHashed, ValidationStatus,
};
use holochain_zome_types::warrant::{ChainIntegrityWarrant, SignedWarrant, WarrantProof};
use std::collections::HashMap;
use std::ops::Deref;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;

/// The database handle of a store, with what all clones of the store share. One pointer, so that the
/// conductor's futures, nearly all of which hold a store, don't grow by it.
#[derive(Debug)]
pub struct Shared<Db>(Arc<Inner<Db>>);

#[derive(Debug)]
struct Inner<Db> {
    db: Db,
    /// Another node said a record is refused, and this one hasn't looked for itself yet.
    must_check: AtomicBool,
}

impl<Db> Shared<Db> {
    pub(super) fn new(db: Db) -> Self {
        let must_check = AtomicBool::new(false);
        Self(Arc::new(Inner { db, must_check }))
    }

    pub(super) fn check_soon(&self) {
        self.0.must_check.store(true, Ordering::Relaxed);
    }
}

impl<Db> Clone for Shared<Db> {
    fn clone(&self) -> Self {
        Self(self.0.clone())
    }
}

impl<Db> Deref for Shared<Db> {
    type Target = Db;

    fn deref(&self) -> &Db {
        &self.0.db
    }
}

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

/// Whether a delete or an update may take something away or replace it: one of its own ops has a
/// verdict, and none that came with it still waits for one. Upstream lets it at the first verdict on
/// any op, so that one the rules refuse worked until they got to it. Asked again at each verdict.
/// `AgentActivity` is left out: it is about the chain, and can wait long for a record before it.
/// Everything else counts at once.
pub(super) async fn is_judged(tx: &mut TxWrite<Dht>, action: &Action) -> StateMutationResult<bool> {
    use ChainOpType::{DeleteEntry, DeleteLink, DeleteRecord, UpdateEntry, UpdateRecord};
    let own = match action.data {
        ActionData::DeleteLink(_) => vec![DeleteLink],
        ActionData::Delete(_) => vec![DeleteRecord, DeleteEntry],
        ActionData::Update(_) => vec![UpdateRecord, UpdateEntry],
        _ => return Ok(true),
    };
    let mut judged = false;
    for op_type in action_to_op_types(action) {
        if op_type == ChainOpType::AgentActivity {
            continue;
        }
        let hash = ChainOpUniqueForm::op_hash(op_type, action);
        if tx
            .as_mut()
            .get_limbo_chain_op(hash.clone())
            .await?
            .is_some()
        {
            return Ok(false);
        }
        if own.contains(&op_type) {
            judged |= tx.as_mut().get_chain_op(hash).await?.is_some();
        }
    }
    Ok(judged)
}

impl DhtStore<DbWrite<Dht>> {
    /// Whether a node said a record is refused since this was last asked. Its warrant waits for this
    /// node's own check, which the caller starts, so that a made-up one hides an honest record for a
    /// moment only.
    pub fn take_must_check(&self) -> bool {
        self.db.0.must_check.swap(false, Ordering::Relaxed)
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
