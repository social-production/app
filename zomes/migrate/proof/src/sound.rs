//! A proof checked by itself, apart from the record it stands before. The health zome does this
//! once, when the proof is written; readers and other rules then rely on it.

use hdi::prelude::*;

use crate::{MigratedFrom, Start, MAGIC};

/// Whether the proof is sound by itself: signed by its author, its entry matching its hash, and
/// saying whose device wrote it.
pub fn sound(proof: &MigratedFrom) -> ExternResult<bool> {
    if proof.magic != MAGIC || !signed(&proof.action, &proof.signature)? {
        return Ok(false);
    }
    let whole = match (proof.action.entry_hash(), &proof.entry) {
        (Some(hash), Some(bytes)) => hash_entry(app_entry(bytes.clone()))? == *hash,
        (None, None) => true,
        _ => false,
    };
    Ok(whole && person_proven(proof)?)
}

fn signed(action: &Action, signature: &Signature) -> ExternResult<bool> {
    verify_signature(action.author().clone(), signature.clone(), action.clone())
}

/// A record that cites a pass comes with the start of its device's old chain, which holds that
/// pass. Nobody on this network checked it when that device joined the old one, so every signature
/// in it is checked here: anyone can write a pass that names somebody else. A delete can't cite
/// one itself, so there the start alone says who.
fn person_proven(proof: &MigratedFrom) -> ExternResult<bool> {
    let cited = cited(proof);
    let Some(start) = &proof.start else {
        return Ok(cited.is_none());
    };
    let removal = matches!(
        proof.action.data,
        ActionData::Delete(_) | ActionData::DeleteLink(_)
    );
    match cited {
        Some(hash) if hash_action(start.action.clone())? == hash => {}
        None if removal => {}
        _ => return Ok(false),
    }
    begins_here(start, proof.action.author())
}

/// Whether `start` begins a chain of `device`'s in this network as it was before the reset, with a
/// pass that lets it act for its person. A chat keeps its seed through a reset, so what was written
/// in another chat is refused here (ADR 0188).
pub fn begins_here(start: &Start, device: &AgentPubKey) -> ExternResult<bool> {
    let Some(joined) = pass_proof::joined(&start.action) else {
        return Ok(false);
    };
    let Some(pass) = &joined.pass else {
        return Ok(false);
    };
    let seed = dna_info()?.modifiers.network_seed;
    Ok(start.action.author() == device
        && joined.network.as_deref() == pass_proof::own_network(&seed)
        && signed(&start.action, &start.signature)?
        && pass_proof::check(pass, device)?.is_ok())
}

/// The pass the old record cites.
pub(crate) fn cited(proof: &MigratedFrom) -> Option<ActionHash> {
    if let ActionData::CreateLink(link) = &proof.action.data {
        return pass_proof::split_tag(&link.tag.0).1;
    }
    pass_proof::cited_in_entry(proof.entry.as_ref()?)
}

pub(crate) fn app_entry(bytes: Vec<u8>) -> Entry {
    Entry::App(AppEntryBytes(SerializedBytes::from(UnsafeBytes::from(
        bytes,
    ))))
}
