//! The charter founds a space (ADR 0065): anyone may found one in the commons; in a private
//! clone only the creator its seed names may. From M3 it changes only through passed `Edit`
//! proposals, applied at read time (ADR 0033).

use hdi::prelude::*;
use sp_core::project::{check_fields, CharterFields, DESCRIPTION_MAX, MODES, SUBTYPES};
use sp_governance::phases::PROPOSAL;

use crate::{creator, invalid, Charter};

pub fn validate_create(c: &Charter, author: &AgentPubKey) -> ExternResult<ValidateCallbackResult> {
    if creator()?.is_some_and(|creator| &creator != author) {
        return invalid("only the creator its seed names can found this private space");
    }
    match check_charter(c) {
        Ok(()) => Ok(ValidateCallbackResult::Valid),
        Err(reason) => invalid(&reason),
    }
}

/// The "charter" anchor link (how a private clone finds its one space) points at a charter
/// its author wrote.
pub fn validate_anchor(
    action: &TypedAction<CreateLinkData>,
) -> ExternResult<ValidateCallbackResult> {
    let founder = match action.target_address.clone().into_action_hash() {
        Some(hash) => crate::space_creator(&hash)?,
        None => None,
    };
    if founder == Some(migrate_proof::link_origin(action)?.author) {
        Ok(ValidateCallbackResult::Valid)
    } else {
        invalid("only a space's creator links its charter")
    }
}

/// Which spaces have a picture and cover: channels and communities (ADR 0109; the Platform's
/// by a network vote since ADR 0148), and since ADR 0117 projects, services, proposals and
/// events. Help requests, threads and posts don't.
pub fn takes_art(mode: &str, _title: &str) -> bool {
    if sp_scope::is_scope(mode) {
        return true;
    }
    mode != sp_help::MODE && !sp_discussion::is_discussion(mode)
}

fn check_charter(c: &Charter) -> Result<(), String> {
    let art = c.picture.is_some() || c.cover.is_some();
    if art && !takes_art(&c.mode, &c.title) {
        return Err("requests, threads and posts have no picture or cover".into());
    }
    if c.description.trim().is_empty() || c.description.chars().count() > DESCRIPTION_MAX {
        return Err(format!(
            "description must be 1–{DESCRIPTION_MAX} characters"
        ));
    }
    // The Network software (ADR 0126): fixed, and only in the commons.
    if sp_scope::is_network_software(&c.mode, &c.title, &c.tags) {
        sp_scope::check_network_software(&c.description, &c.subtype, &c.tags)?;
        if creator().map_err(|e| e.to_string())?.is_some() {
            return Err("the Network software lives in the commons".into());
        }
    }
    // An event (ADR 0057), help request (ADR 0067), thread or post (ADR 0070) checks its kind here and the shared
    // field limits below.
    let (mode, subtype) = if c.mode == sp_event::MODE {
        sp_event::check_kind(&c.mode, &c.subtype)?;
        (MODES[0], SUBTYPES[0])
    } else if c.mode == sp_help::MODE {
        sp_help::check_kind(&c.mode, &c.subtype)?;
        (MODES[0], SUBTYPES[0])
    } else if sp_discussion::is_discussion(&c.mode) {
        // A thread or post (ADR 0070).
        sp_discussion::check_kind(&c.mode, &c.subtype)?;
        (MODES[0], SUBTYPES[0])
    } else if sp_scope::is_scope(&c.mode) {
        check_scope_charter(c)?;
        (MODES[0], SUBTYPES[0])
    } else if c.mode == PROPOSAL {
        // A proposal has no type yet (ADR 0059); its leading plan gives it one.
        if c.subtype != SUBTYPES[0] {
            return Err("a proposal has no subtype until a plan gives it one".into());
        }
        (MODES[0], SUBTYPES[0])
    } else {
        (c.mode.as_str(), c.subtype.as_str())
    };
    crate::place::check_optional(c.place.as_ref(), Some(&c.location_label))?;
    if c.pins.is_some() {
        // Pins come only from passed edits (ADR 0129).
        return Err("a space is founded with no pins".into());
    }
    check_fields(&CharterFields {
        title: &c.title,
        mode,
        subtype,
        location_label: &c.location_label,
        phase: &c.phase,
        tags: &c.tags,
    })
}

/// A channel or community (ADR 0068): the title is its handle, the subtype its join policy.
/// A closed community lives in its own clone (a private seed); public scopes in the commons.
fn check_scope_charter(c: &Charter) -> Result<(), String> {
    let in_clone = creator().map_err(|e| e.to_string())?.is_some();
    if sp_scope::is_platform(&c.mode, &c.title) {
        // The fixed Platform channel (ADR 0095), in the commons only.
        sp_scope::check_platform(&c.description, &c.subtype, &c.tags)?;
        return if in_clone {
            Err("the Platform channel lives in the commons".into())
        } else {
            Ok(())
        };
    }
    sp_scope::check_scope(&c.mode, &c.title, &c.subtype)?;
    match (c.subtype == "closed", in_clone) {
        (true, true) | (false, false) => Ok(()),
        (true, false) => Err("a closed community has its own private network".into()),
        (false, true) => Err("only a closed community lives in a private network".into()),
    }
}

#[cfg(test)]
mod tests {
    use super::takes_art;

    #[test]
    fn projects_and_events_have_art_but_requests_threads_and_posts_dont() {
        for mode in [
            "productive",
            "proposal",
            "collective-service",
            "event",
            "channel",
        ] {
            assert!(takes_art(mode, "seeds"), "{mode}");
        }
        for mode in ["help-request", "thread", "post"] {
            assert!(!takes_art(mode, "seeds"), "{mode}");
        }
        assert!(
            takes_art("channel", "platform"),
            "the Platform's picture is voted on (ADR 0148)"
        );
    }
}
