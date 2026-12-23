//! A body's read-only payment key, sealed to each purchaser (ADR 0140 item 3): a `BodyKeys` link
//! from the body or one of its purchaser changes to a purchaser on that list, written by another
//! (or the same) purchaser on it. The tag is the sealed key, so every full node stores and serves
//! it and only the recipient's own keystore opens it. Nothing here can read the key.

use hdi::prelude::*;

use crate::purchasers::typed;
use crate::{body_at, invalid, valid, EntryTypes};

/// A link tag's limit, less room for the encoding.
pub const SEALED_MAX: usize = 900;

/// The purchasers listed at `hash`: a body (its founder alone) or a purchaser change.
fn list_at(hash: &AnyLinkableHash) -> ExternResult<Option<Vec<AgentPubKey>>> {
    if let Some((_, founder)) = body_at(hash)? {
        return Ok(Some(vec![founder]));
    }
    let Some(action) = hash.clone().into_action_hash() else {
        return Ok(None);
    };
    Ok(match typed(&must_get_valid_record(action)?)? {
        Some(EntryTypes::Purchasers(p)) => Some(p.purchasers),
        _ => None,
    })
}

pub fn validate(action: &TypedAction<CreateLinkData>) -> ExternResult<ValidateCallbackResult> {
    let tag = pass_proof::own_tag(&action.tag);
    if tag.is_empty() || tag.len() > SEALED_MAX {
        return invalid("a sealed key is the link's tag");
    }
    let Some(to) = action.target_address.clone().into_agent_pub_key() else {
        return invalid("a sealed key is for a purchaser");
    };
    // A carried key is its original sealer's (ADR 0146).
    let author = migrate_proof::link_origin(action)?.author;
    match list_at(&action.base_address)? {
        Some(list) if list.contains(&author) && list.contains(&to) => valid(),
        Some(_) => invalid("purchasers seal the key to purchasers"),
        None => invalid("a sealed key hangs from a body or its purchaser change"),
    }
}
