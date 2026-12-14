//! A proof checked by itself, apart from the record it stands before.

use hdi::prelude::*;

use crate::{MigratedFrom, MAGIC};

/// Whether the proof is sound by itself: signed by its author, entry matching its hash.
pub fn sound(proof: &MigratedFrom) -> ExternResult<bool> {
    if proof.magic != MAGIC
        || !verify_signature(
            proof.action.author().clone(),
            proof.signature.clone(),
            proof.action.clone(),
        )?
    {
        return Ok(false);
    }
    Ok(match (proof.action.entry_hash(), &proof.entry) {
        (Some(hash), Some(bytes)) => hash_entry(app_entry(bytes.clone()))? == *hash,
        (None, None) => true,
        _ => false,
    })
}

fn app_entry(bytes: Vec<u8>) -> Entry {
    Entry::App(AppEntryBytes(SerializedBytes::from(UnsafeBytes::from(
        bytes,
    ))))
}

