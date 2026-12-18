use hdi::prelude::*;
use sp_governance::standing::{check_vouch_cap, VOUCH_CAP_WINDOW_US};

use crate::founders::is_founder;
use crate::{invalid, typed_entry, EntryTypes, StandingProof, UnitEntryTypes, Vouch};

/// A vouch is valid when the voucher is Full at the time and under the 30-day cap.
pub fn validate_create(
    v: &Vouch,
    action: &TypedAction<CreateData>,
) -> ExternResult<ValidateCallbackResult> {
    let origin = crate::create_origin(action, v)?;
    if v.vouchee == origin.author {
        return invalid("agents cannot vouch for themselves");
    }
    let at = origin.time;
    if let Some(reason) = not_full(&v.voucher_standing, &origin.author, at)? {
        return invalid(&format!("voucher: {reason}"));
    }
    let earlier =
        crate::earlier_creates(action, UnitEntryTypes::Vouch, VOUCH_CAP_WINDOW_US, &origin)?;
    match check_vouch_cap(&earlier, at.as_micros()) {
        Ok(()) => Ok(ValidateCallbackResult::Valid),
        Err(e) => invalid(&e.to_string()),
    }
}

/// `None` when the proof shows `author` was Full before `at` (the action's time to judge).
pub(crate) fn not_full(
    proof: &StandingProof,
    author: &AgentPubKey,
    at: Timestamp,
) -> ExternResult<Option<String>> {
    match proof {
        StandingProof::Founder if is_founder(author)? => Ok(None),
        StandingProof::Founder => Ok(Some("not a founder".into())),
        StandingProof::Seat(hash) => match crate::founders::seat_holder(hash)? {
            Some((agent, given)) if &agent == author && given < at => Ok(None),
            _ => Ok(Some("standing proof is not their founding seat".into())),
        },
        StandingProof::Grant(hash) => {
            let record = must_get_valid_record(hash.clone())?;
            let is_grant = matches!(typed_entry(&record)?, Some(EntryTypes::StandingGrant(_)));
            if !is_grant || &migrate_proof::record_author(&record)? != author {
                return Ok(Some("standing proof is not their own grant".into()));
            }
            if migrate_proof::record_time(&record)? >= at {
                return Ok(Some("standing grant is newer than this action".into()));
            }
            Ok(None)
        }
    }
}

/// Read a cited vouch record (used by standing grants).
pub fn load(hash: &ActionHash) -> ExternResult<Option<(AgentPubKey, Vouch, i64)>> {
    let record = must_get_valid_record(hash.clone())?;
    let Some(EntryTypes::Vouch(vouch)) = typed_entry(&record)? else {
        return Ok(None);
    };
    let origin = migrate_proof::record_origin(&record)?;
    let (author, at) = (origin.author, origin.time.as_micros());
    Ok(Some((author, vouch, at)))
}
