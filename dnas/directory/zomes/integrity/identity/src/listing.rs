use hdi::prelude::*;
use holo_hash::AgentPubKeyB64;
use sp_core::project::{check_fields, CharterFields, MODES, SUBTYPES, SUMMARY_MAX, TAG_MAX};
use sp_governance::projects::{check_new_member_project_cap, NEW_PROJECT_WINDOW_US};

use crate::vouch::not_full;
use crate::{invalid, typed_entry, EntryTypes, StandingProof, UnitEntryTypes};

/// `<creator key>.<nonce>` (see `project_integrity::creator_in_seed`).
const NETWORK_SEED_MAX: usize = 128;

/// A project in the directory (docs/plans/M2-projects.md). The project itself lives in its
/// own clone of the project DNA, joined with `network_seed` and the author as creator.
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct ProjectListing {
    pub network_seed: String,
    pub title: String,
    pub summary: String,
    pub mode: String,
    pub subtype: String,
    pub location_label: String,
    pub phase: String,
    pub tags: Vec<String>,
    /// Full members cite their standing and skip the New-member limit.
    pub creator_standing: Option<StandingProof>,
    /// A channel's or community's picture and cover (`ScopeImage` records, ADR 0109): the
    /// creator mirrors its scope's passed charter here, so rows need no read of the clone.
    #[serde(default)]
    pub picture: Option<EntryHash>,
    #[serde(default)]
    pub cover: Option<EntryHash>,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}

/// Valid fields, and either a Full-standing proof or room under the New-member limit.
pub fn validate_create(
    l: &ProjectListing,
    action: &TypedAction<CreateData>,
) -> ExternResult<ValidateCallbackResult> {
    if let Err(reason) = check(l) {
        return invalid(&reason);
    }
    let origin = crate::create_origin(action, l)?;
    let own_seed = format!("{}.", AgentPubKeyB64::from(origin.author.clone()));
    if !l.network_seed.starts_with(&own_seed) {
        return invalid("a listing's project must name its author as creator");
    }
    let at = origin.time;
    if let Some(proof) = &l.creator_standing {
        return match not_full(proof, &origin.author, at)? {
            Some(reason) => invalid(&format!("creator: {reason}")),
            None => Ok(ValidateCallbackResult::Valid),
        };
    }
    let window = NEW_PROJECT_WINDOW_US;
    let earlier = crate::earlier_creates(action, UnitEntryTypes::ProjectListing, window, &origin)?;
    match check_new_member_project_cap(&earlier, at.as_micros()) {
        Ok(()) => Ok(ValidateCallbackResult::Valid),
        Err(reason) => invalid(&reason),
    }
}

/// The creator keeps the listing in step with the charter; the project it points to never changes.
pub fn validate_update(
    l: &ProjectListing,
    action: &TypedAction<UpdateData>,
) -> ExternResult<ValidateCallbackResult> {
    let original = must_get_valid_record(action.original_action_address.clone())?;
    let editor = migrate_proof::entry_origin(action, migrate_proof::Kind::Update, l)?.author;
    if migrate_proof::record_author(&original)? != editor {
        return invalid("only the project's creator can update its listing");
    }
    let Some(EntryTypes::ProjectListing(before)) = typed_entry(&original)? else {
        return invalid("a listing can only update a listing");
    };
    if before.network_seed != l.network_seed {
        return invalid("a listing cannot move to another project");
    }
    match check(l) {
        Ok(()) => Ok(ValidateCallbackResult::Valid),
        Err(reason) => invalid(&reason),
    }
}

fn check(l: &ProjectListing) -> Result<(), String> {
    if l.network_seed.len() > NETWORK_SEED_MAX || l.network_seed.split_once('.').is_none() {
        return Err("a listing needs its project's network seed".into());
    }
    if l.summary.chars().count() > SUMMARY_MAX {
        return Err(format!("summary must be at most {SUMMARY_MAX} characters"));
    }
    let scope = l.mode == "channel" || l.mode == "community";
    if !scope && (l.picture.is_some() || l.cover.is_some()) {
        return Err("only a channel or community has a picture and cover".into());
    }
    // Other kinds (ADR 0057: events, later help requests, communities, channels) get shape
    // checks only; their clone's own DNA holds the rules, so new kinds need no directory reset.
    let (mode, subtype) = if MODES.contains(&l.mode.as_str()) {
        (l.mode.as_str(), l.subtype.as_str())
    } else {
        check_other_kind(&l.mode, &l.subtype)?;
        (MODES[0], SUBTYPES[0])
    };
    check_fields(&CharterFields {
        title: &l.title,
        mode,
        subtype,
        location_label: &l.location_label,
        phase: &l.phase,
        tags: &l.tags,
    })
}

/// A kind is a lowercase slug (`event`, `help-request`, …), at most 24 characters.
const KIND_MAX: usize = 24;

fn check_other_kind(kind: &str, subtype: &str) -> Result<(), String> {
    let slug = kind.len() <= KIND_MAX
        && kind.starts_with(|c: char| c.is_ascii_lowercase())
        && kind.chars().all(|c| c.is_ascii_lowercase() || c == '-');
    if !slug {
        return Err(format!("unknown listing kind {kind:?}"));
    }
    if subtype.chars().count() > TAG_MAX {
        return Err(format!(
            "a listing's type must be at most {TAG_MAX} characters"
        ));
    }
    Ok(())
}
