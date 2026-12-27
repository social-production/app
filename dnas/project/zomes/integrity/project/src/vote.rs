//! A vote, and changing it (ADR 0191). Integrity checks what every validator can reproduce: who
//! may vote, and that a changed vote names an earlier one of the same person on the same
//! proposal. Which vote counts is worked out by readers (`sp_governance::votes`).

use hdi::prelude::*;
use sp_governance::votes::{next_change, MAX_CHANGES};

use crate::links::is_membership;
use crate::{invalid, EntryTypes, Vote};

pub fn validate(
    v: &Vote,
    action: &TypedAction<CreateData>,
) -> ExternResult<ValidateCallbackResult> {
    let origin = crate::create_origin(action, v)?;
    let Some(EntryTypes::Proposal(proposal)) =
        crate::typed_entry(&must_get_valid_record(v.proposal.clone())?)?
    else {
        return invalid("a vote must be on a proposal");
    };
    if let Err(reason) = check_change(v, &origin)? {
        return invalid(reason);
    }
    let member = match &v.membership {
        Some(m) => is_membership(m, &origin.author, Some(origin.time), Some(&proposal.space))?,
        None => false,
    };
    if member || (v.membership.is_none() && crate::space::platform_tagged(&proposal.space)?) {
        return Ok(ValidateCallbackResult::Valid);
    }
    invalid("only members can vote")
}

/// A changed vote names the one it replaces and is one further along, up to the most changes
/// allowed. Times aren't compared: a person's devices may not agree on the time.
fn check_change(
    v: &Vote,
    origin: &migrate_proof::Origin,
) -> ExternResult<Result<(), &'static str>> {
    let Some(old) = &v.replaces else {
        return Ok(if v.change == 0 {
            Ok(())
        } else {
            Err("a changed vote names the one it replaces")
        });
    };
    if v.change == 0 || v.change > MAX_CHANGES {
        return Ok(Err("a vote can be changed only so often"));
    }
    if origin.moved {
        // Checked in the network it was cast in; what it replaced may have stayed there.
        return Ok(Ok(()));
    }
    let record = must_get_valid_record(old.clone())?;
    let Some(EntryTypes::Vote(before)) = crate::typed_entry(&record)? else {
        return Ok(Err("a changed vote replaces a vote"));
    };
    let same = before.proposal == v.proposal
        && migrate_proof::record_author(&record)? == origin.author
        && next_change(Some(before.change)) == Some(v.change);
    Ok(if same {
        Ok(())
    } else {
        Err("a changed vote replaces the voter's own vote on that proposal")
    })
}
