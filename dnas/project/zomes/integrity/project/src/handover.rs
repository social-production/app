//! Hand-overs (ADR 0136): after a request passes, a member on each side signs that the asset was
//! sent or received, with a photo; then each side's members vote that it happened
//! (`AssetMotion::HandOver`). A person borrowing for themselves signs their own side.

use hdi::prelude::*;
use sp_core::limits::SHORT_TEXT_MAX;

use crate::asset::{entry_at, PHOTOS_MAX};
use crate::asset_motion::AssetMotion;
use crate::links::{is_membership, membership_space};
use crate::{invalid, EntryTypes, ProposalKind};

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Eq)]
pub enum Side {
    Sent,
    Received,
    /// Back with the manager (ADR 0138): only the manager's members sign it and vote on it.
    Returned,
}

#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct HandOver {
    /// The request proposal (either half) this hand-over carries out.
    pub request: ActionHash,
    pub side: Side,
    /// The signer's `Members` link in either side's space; `None` for a personal borrower.
    pub membership: Option<ActionHash>,
    pub note: String,
    pub photos: Vec<EntryHash>,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}

pub fn validate(
    h: &HandOver,
    action: &TypedAction<CreateData>,
) -> ExternResult<ValidateCallbackResult> {
    let origin = crate::create_origin(action, h)?;
    let at = origin.time;
    if h.note.chars().count() > SHORT_TEXT_MAX * 10 || h.photos.len() > PHOTOS_MAX {
        return invalid("a hand-over has a short note and a few photos");
    }
    let record = must_get_valid_record(h.request.clone())?;
    let Some(EntryTypes::Proposal(p)) = crate::typed_entry(&record)? else {
        return invalid("a hand-over carries out a request");
    };
    let ProposalKind::Asset(AssetMotion::Request(request)) = &p.kind else {
        return invalid("a hand-over carries out a request");
    };
    let author = &origin.author;
    let Some(membership) = &h.membership else {
        return if request.for_user
            && h.side != Side::Returned
            && &migrate_proof::record_author(&record)? == author
        {
            Ok(ValidateCallbackResult::Valid)
        } else {
            invalid("only a person borrowing for themselves signs without a membership")
        };
    };
    if !is_membership(membership, author, Some(at), None)? {
        return invalid("the signer's own membership");
    }
    let space = membership_space(membership)?;
    let manager = match (&request.away, entry_at(&request.asset)?) {
        (None, Some(EntryTypes::Asset(a))) => Some(a.manager),
        _ => None,
    };
    // A custodian's request is proposed in the manager itself.
    let manager = manager.or_else(|| request.for_user.then(|| p.space.clone()));
    if h.side == Side::Returned {
        return if request.use_up || space.is_none() || space != manager {
            invalid("the manager's members sign a loan's return")
        } else {
            Ok(ValidateCallbackResult::Valid)
        };
    }
    if space.as_ref() == Some(&p.space) || (space.is_some() && space == manager) {
        Ok(ValidateCallbackResult::Valid)
    } else {
        invalid("a member of either side signs")
    }
}
