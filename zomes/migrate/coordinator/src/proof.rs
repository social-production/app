//! The old → new links (ADR 0131 amendment). The link's tag holds the old signed action, so a
//! reader on the new network alone can check that the old hash is that action's hash and that
//! the action's author (whose key is the same on both networks) made the link. Anyone else's
//! link counts only when the new record is a carried copy of that very action (ADR 0146), so
//! nobody can point someone else's old record at a record of their own.
//!
//! Until the launch reset adds a proper link type, the health zome's generic link carries it,
//! tagged `MIGRATED` first, from the old hash (a base that needs no entry) to the new one.

use hdk::prelude::*;
use health_integrity::LinkTypes;

pub const MIGRATED: &[u8] = b"migrated:";
/// Holochain refuses tags over 1 000 bytes; a record too big to prove can't be followed.
const TAG_MAX: usize = 1_000;

#[derive(Serialize, Deserialize, Debug)]
struct Proof {
    action: Action,
    signature: Signature,
}

/// Link `old` to `new` with proof. Returns `false` if the old action is too big to carry.
pub fn link(old: &SignedActionHashed, new: &ActionHash) -> ExternResult<bool> {
    let proof = Proof {
        action: old.action().clone(),
        signature: old.signature().clone(),
    };
    let mut tag = MIGRATED.to_vec();
    tag.extend(encode(&proof).map_err(|e| wasm_error!(e))?);
    if tag.len() > TAG_MAX {
        return Ok(false);
    }
    let base = AnyLinkableHash::from(old.as_hash().clone());
    create_link(
        base,
        new.clone(),
        LinkTypes::AllHeartbeats,
        LinkTag::new(tag),
    )?;
    Ok(true)
}

/// The new hash `old` moved to. Its author's own link wins; otherwise the earliest carried
/// copy (ADR 0146), so everyone following `old` lands on the same record.
pub fn moved_to(old: &ActionHash) -> ExternResult<Option<ActionHash>> {
    let base = AnyLinkableHash::from(old.clone());
    let query = LinkQuery::try_new(base, LinkTypes::AllHeartbeats)?
        .tag_prefix(LinkTag::new(MIGRATED.to_vec()));
    let mut carried: Vec<(Timestamp, ActionHash)> = Vec::new();
    for link in get_links(query, GetStrategy::default())? {
        let Some(new) = link.target.clone().into_action_hash() else {
            continue;
        };
        match proven(old, &link)? {
            Some(true) => return Ok(Some(new)),
            Some(false) if carried_copy(old, &new, &link.author)? => {
                carried.push((link.timestamp, new));
            }
            _ => {}
        }
    }
    carried.sort();
    Ok(carried.into_iter().next().map(|(_, new)| new))
}

/// `Some(true)`: the old action's author made the link; `Some(false)`: someone else did, and
/// the new record must show it is a carried copy; `None`: the proof doesn't hold.
fn proven(old: &ActionHash, link: &Link) -> ExternResult<Option<bool>> {
    let Some(bytes) = link.tag.0.strip_prefix(MIGRATED) else {
        return Ok(None);
    };
    let Ok(proof) = decode::<_, Proof>(bytes) else {
        return Ok(None);
    };
    let author = proof.action.author().clone();
    if hash_action(proof.action.clone())? != *old
        || !verify_signature(author.clone(), proof.signature, proof.action)?
    {
        return Ok(None);
    }
    Ok(Some(author == link.author))
}

/// The record at `new` was written by `carrier` right after a `MigratedFrom` proof of `old`.
fn carried_copy(old: &ActionHash, new: &ActionHash, carrier: &AgentPubKey) -> ExternResult<bool> {
    let Some(record) = get(new.clone(), GetOptions::default())? else {
        return Ok(false);
    };
    let Some(prev) = record.action().prev_action() else {
        return Ok(false);
    };
    if record.action().author() != carrier {
        return Ok(false);
    }
    let Some(before) = get(prev.clone(), GetOptions::default())? else {
        return Ok(false);
    };
    let Some(Entry::App(bytes)) = before.entry().as_option() else {
        return Ok(false);
    };
    let Ok(proof) = decode::<_, migrate_proof::MigratedFrom>(bytes.bytes()) else {
        return Ok(false);
    };
    Ok(proof.magic == migrate_proof::MAGIC && hash_action(proof.action)? == *old)
}
