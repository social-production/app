//! The old → new links (ADR 0131 amendment). The link's tag holds the old signed action, so a
//! reader on the new network alone can check that the old hash is that action's hash and that
//! the action's author (whose key is the same on both networks) made the link. Nobody can
//! point someone else's old record at a record of their own.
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

/// The new hash `old` moved to, from the first link whose proof holds.
pub fn moved_to(old: &ActionHash) -> ExternResult<Option<ActionHash>> {
    let base = AnyLinkableHash::from(old.clone());
    let query = LinkQuery::try_new(base, LinkTypes::AllHeartbeats)?
        .tag_prefix(LinkTag::new(MIGRATED.to_vec()));
    for link in get_links(query, GetStrategy::default())? {
        if proven(old, &link)? {
            if let Some(new) = link.target.into_action_hash() {
                return Ok(Some(new));
            }
        }
    }
    Ok(None)
}

fn proven(old: &ActionHash, link: &Link) -> ExternResult<bool> {
    let Some(bytes) = link.tag.0.strip_prefix(MIGRATED) else {
        return Ok(false);
    };
    let Ok(proof) = decode::<_, Proof>(bytes) else {
        return Ok(false);
    };
    let author = proof.action.author().clone();
    if author != link.author || hash_action(proof.action.clone())? != *old {
        return Ok(false);
    }
    verify_signature(author, proof.signature, proof.action)
}
