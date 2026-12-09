//! Which proposals a space takes, by its kind (split out of `governance.rs` for size).

use hdi::prelude::ActionHash;

use crate::ProposalKind;

/// An edit's tags fit the charter's limits (`sp_core`'s, read here so `sp_core` stays as it is).
pub(crate) fn check_tags(tags: &[String]) -> Result<(), String> {
    use sp_core::project::{TAGS_MAX, TAG_MAX};
    let fits = |t: &String| !t.trim().is_empty() && t.chars().count() <= TAG_MAX;
    if tags.len() > TAGS_MAX || !tags.iter().all(fits) {
        return Err(format!("at most {TAGS_MAX} tags of 1–{TAG_MAX} characters"));
    }
    Ok(())
}

/// Channels and communities (ADR 0068) take removals; their handle (the title) never changes,
/// since items name them by it. Nothing else takes removals.
pub fn check_scope_kind(mode: &str, kind: &ProposalKind) -> Result<(), String> {
    let scope = sp_scope::is_scope(mode);
    match kind {
        ProposalKind::RemoveMember { .. } if !scope => {
            Err("only channels and communities remove members".into())
        }
        ProposalKind::Edit { title: Some(_), .. } if scope => {
            Err("a channel's or community's name is its handle and stays".into())
        }
        ProposalKind::Edit { tags: Some(_), .. } if scope => {
            Err("a channel or community has no tags to change".into())
        }
        ProposalKind::Edit { pins: Some(_), .. } if !scope => {
            Err("only channels and communities pin items".into())
        }
        // The Platform's title never changes, so "" can't make it look like one here.
        ProposalKind::Edit { picture, cover, .. }
            if (picture.is_some() || cover.is_some()) && !crate::charter::takes_art(mode, "") =>
        {
            Err("requests, threads and posts have no picture or cover".into())
        }
        ProposalKind::RequestSettings {
            mode: requests,
            reason,
            ..
        } => sp_service::check_settings(
            crate::applied::typed_as(mode, "collective-service"),
            requests,
            reason,
        ),
        ProposalKind::Asset(_) if scope => Err("channels and communities hold no assets".into()),
        ProposalKind::Batch(_) | ProposalKind::Arrival(_) if scope => {
            Err("channels and communities produce nothing".into())
        }
        ProposalKind::Convert { .. } if scope => {
            Err("channels and communities don't convert".into())
        }
        ProposalKind::Software(_)
            if !sp_software::takes_software(crate::applied::typed_as(mode, "productive")) =>
        {
            Err("only productive projects and collective services take software proposals".into())
        }
        _ => Ok(()),
    }
}

/// An edit's fields, borrowed from `ProposalKind::Edit` (`art`: it changes the picture or cover).
pub(crate) struct EditFields<'a> {
    pub title: &'a Option<String>,
    pub description: &'a Option<String>,
    pub location: &'a Option<String>,
    pub place: &'a Option<Box<crate::Place>>,
    pub art: bool,
    pub tags: &'a Option<Vec<String>>,
    pub pins: &'a Option<Vec<ActionHash>>,
}

/// An edit changes something, and what it changes fits the charter's limits.
pub(crate) fn check_edit(e: &EditFields) -> Result<(), String> {
    use sp_core::project::{DESCRIPTION_MAX, LOCATION_LABEL_MAX, TITLE_MAX};
    let within =
        |text: &Option<String>, max: usize| text.as_ref().is_none_or(|t| t.chars().count() <= max);
    if e.title.is_none()
        && e.description.is_none()
        && e.location.is_none()
        && !e.art
        && e.tags.is_none()
        && e.pins.is_none()
    {
        return Err("an edit must change something".into());
    }
    if let Some(tags) = e.tags {
        check_tags(tags)?;
    }
    if let Some(pins) = e.pins {
        let mut seen = pins.clone();
        seen.sort();
        seen.dedup();
        if pins.len() > sp_scope::PINS_MAX || seen.len() != pins.len() {
            return Err(format!("at most {} different pins", sp_scope::PINS_MAX));
        }
    }
    let title_ok =
        e.title.as_ref().is_none_or(|t| !t.trim().is_empty()) && within(e.title, TITLE_MAX);
    let description_ok = e.description.as_ref().is_none_or(|d| !d.trim().is_empty())
        && within(e.description, DESCRIPTION_MAX);
    if !(title_ok && description_ok && within(e.location, LOCATION_LABEL_MAX)) {
        return Err("an edit's fields must fit the charter's limits".into());
    }
    crate::place::check_optional(e.place.as_deref(), e.location.as_deref())
}
