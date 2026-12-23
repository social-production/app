//! Loans (ADR 0138): write-offs after 30 days overdue, and the `Loans` index from a borrower
//! (a custodian or a space, by path) to the manager-side request, so anyone's loans are found
//! without reading every manager. Whether a loan passed, came back or is overdue, readers decide
//! from the manager's decisions.

use hdi::prelude::*;
use sp_asset::loan::may_write_off;

use crate::asset_motion::{AssetMotion, AssetRequest};
use crate::{invalid, EntryTypes, ProposalKind};

/// The manager-side request at `hash`: its space, author and request.
pub fn request_at(
    hash: &ActionHash,
) -> ExternResult<Option<(ActionHash, AgentPubKey, AssetRequest)>> {
    let record = must_get_valid_record(hash.clone())?;
    Ok(match crate::typed_entry(&record)? {
        Some(EntryTypes::Proposal(p)) => match p.kind {
            ProposalKind::Asset(AssetMotion::Request(r)) => {
                Some((p.space, migrate_proof::record_author(&record)?, r))
            }
            _ => None,
        },
        _ => None,
    })
}

/// A loan may be written off by its manager from 30 days past its return date.
pub fn check_write_off(
    request: &ActionHash,
    space: &ActionHash,
    at: Timestamp,
) -> ExternResult<Result<(), String>> {
    Ok(match request_at(request)? {
        Some((s, _, r)) if &s == space && !r.use_up => match r.until {
            Some(until) if may_write_off(until.as_micros(), at.as_micros()) => Ok(()),
            _ => Err("a loan can be written off 30 days after its return date".into()),
        },
        _ => Err("the loan's manager writes it off".into()),
    })
}

/// A `Loans` link: its author proposed the request it points at, with no tag. The base is a
/// path (`sp_asset`'s borrower keys); readers check the request names that borrower.
pub fn validate_link(action: &TypedAction<CreateLinkData>) -> ExternResult<ValidateCallbackResult> {
    let Some(hash) = action.target_address.clone().into_action_hash() else {
        return invalid("a loan link points at a request");
    };
    if !pass_proof::own_tag(&action.tag).is_empty() {
        return invalid("a loan link has no tag");
    }
    match request_at(&hash)? {
        Some((_, author, _)) if author == migrate_proof::link_origin(action)?.author => {
            Ok(ValidateCallbackResult::Valid)
        }
        _ => invalid("a loan link is made by the request's proposer"),
    }
}
