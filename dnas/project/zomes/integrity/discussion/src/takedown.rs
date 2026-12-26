//! Where a moderator's removal is found from the space it is about (ADR 0184). The removal is
//! the directory's record, beside the board that says who moderates. This link points readers of
//! the space at it, and is where validators check the other half: there really is a "Child
//! abuse" report about this item, and the item is in this space. Anyone may write the link, as
//! it does nothing unless the directory's removal names the same item and report and stands.

use hdi::prelude::*;
use sp_moderation::Reason;

use crate::report::report_at;
use crate::{invalid, is_message, ChatMessage};

const HASH: usize = 39;

/// What a pointer's tag names.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Pointer {
    pub report: ActionHash,
    /// The directory's `Takedown`.
    pub takedown: ActionHash,
}

#[must_use]
pub fn pointer_tag(p: &Pointer) -> Vec<u8> {
    [p.report.get_raw_39(), p.takedown.get_raw_39()].concat()
}

/// Read a tag without its citation (`pass_proof::own_tag`).
#[must_use]
pub fn pointer_in(tag: &[u8]) -> Option<Pointer> {
    if tag.len() != 2 * HASH {
        return None;
    }
    let hash = |raw: &[u8]| ActionHash::try_from_raw_39(raw.to_vec()).ok();
    Some(Pointer {
        report: hash(&tag[..HASH])?,
        takedown: hash(&tag[HASH..])?,
    })
}

pub fn validate_pointer(
    action: &TypedAction<CreateLinkData>,
) -> ExternResult<ValidateCallbackResult> {
    let Some(pointer) = pointer_in(pass_proof::own_tag(&action.tag)) else {
        return invalid("a removal names its report and its record");
    };
    let Some((_, report)) = report_at(&pointer.report.into())? else {
        return invalid("a removal answers a report");
    };
    if Reason::parse(&report.reason) != Some(Reason::ChildAbuse) {
        return invalid("only child abuse is removed by a moderator");
    }
    if AnyLinkableHash::from(report.target.clone()) != action.target_address {
        return invalid("a removal is of what its report is about");
    }
    if AnyLinkableHash::from(report.target.clone()) == action.base_address {
        return Ok(ValidateCallbackResult::Valid);
    }
    let record = must_get_valid_record(report.target)?;
    if !is_message(record.action())? {
        return invalid("a removal is listed in the item's own space");
    }
    let message = record
        .entry()
        .to_app_option::<ChatMessage>()
        .map_err(|e| wasm_error!(e))?;
    match message {
        Some(m) if AnyLinkableHash::from(m.space.clone()) == action.base_address => {
            Ok(ValidateCallbackResult::Valid)
        }
        _ => invalid("a removal is listed in the item's own space"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tags_round_trip() {
        let p = Pointer {
            report: ActionHash::from_raw_36(vec![1; 36]),
            takedown: ActionHash::from_raw_36(vec![2; 36]),
        };
        assert_eq!(pointer_in(&pointer_tag(&p)), Some(p));
        assert_eq!(pointer_in(b"media"), None);
    }
}
