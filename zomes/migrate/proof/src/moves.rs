//! What a moved record was called before (ADR 0188). References are action hashes, and those are
//! others in a new network, so everything that points at a moved record is written with its new
//! hash. This is how a rule tells that the new hash really is the same thing: a vote moved for
//! somebody must not end up on another proposal.
//!
//! A record moved once stands right after the proof of its original, whose hash is its old name. One
//! moved again keeps that first proof, and a [`Moves`] entry before the proof names it on each
//! network in between.

use hdi::prelude::*;
use holochain_serialized_bytes::decode;

use crate::{entry_of_health, proof_in, MOVES_INDEX};

/// Marks a [`Moves`] entry.
pub const MOVES_MAGIC: &str = "sp-moves/1";

/// A record as it was in one network on the way.
#[derive(Serialize, Deserialize, SerializedBytes, Clone, Debug, PartialEq, Eq)]
pub struct Stop {
    pub record: Action,
    /// The action right before it there, which wrote the same proof as the one here.
    pub proof: Action,
}

#[hdk_entry_helper]
#[derive(Clone, PartialEq, Eq)]
pub struct Moves {
    pub magic: String,
    pub stops: Vec<Stop>,
}

/// The [`Moves`] in `record`, if that's what it is.
#[must_use]
pub fn moves_in(record: &Record) -> Option<Moves> {
    let moves: Moves = decode(entry_of_health(record, MOVES_INDEX)?).ok()?;
    (moves.magic == MOVES_MAGIC).then_some(moves)
}

/// Looks up a record; `None` when it isn't there now.
pub type Find<'f> = &'f dyn Fn(&ActionHash) -> ExternResult<Option<Record>>;

/// Whether the record at `new` is the one that was `old` in an earlier network.
pub fn moved_copy(new: &ActionHash, old: &ActionHash, find: Find<'_>) -> ExternResult<bool> {
    let before = |record: &Record| match record.action().prev_action() {
        Some(prev) => find(prev),
        None => Ok(None),
    };
    let Some(record) = find(new)? else {
        return Ok(false);
    };
    let Some(proof_record) = before(&record)? else {
        return Ok(false);
    };
    let Some(proof) = proof_in(&proof_record) else {
        return Ok(false);
    };
    if hash_action(proof.action)? == *old {
        return Ok(true);
    }
    let Some(moves) = before(&proof_record)?.as_ref().and_then(moves_in) else {
        return Ok(false);
    };
    for stop in moves.stops {
        if hash_action(stop.record.clone())? == *old {
            // `old` is a hash, so nobody can make up what it was made from: the action before it
            // there, and through that the proof.
            return Ok(
                stop.proof.entry_hash() == proof_record.action().entry_hash()
                    && stop.record.prev_action() == Some(&hash_action(stop.proof)?),
            );
        }
    }
    Ok(false)
}
