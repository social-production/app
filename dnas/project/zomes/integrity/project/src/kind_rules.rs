//! Which proposals a space takes, by its kind (split out of `governance.rs` for size).

use crate::ProposalKind;

/// An edit's tags fit the charter's limits (sp_core's, read here so sp_core stays as it is).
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
