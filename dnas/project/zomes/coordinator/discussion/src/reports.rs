//! Reports (ADR 0071): web's ⋮ Report on a space (project, event, help request, thread, post)
//! or on one of its chat messages and comments (`message_reports.rs`). The state is replayed
//! from the votes (`sp_moderation::replay`); only voters not found to be bots at the time of
//! their vote count, as for proposals (ADR 0033).

use std::collections::BTreeSet;

use acting::{create_entry, create_link};
use discussion_integrity::{EntryTypes, LinkTypes, Report};
use hdk::prelude::*;
use sp_moderation::{check_report, Reason, Resolution, NO, YES};

use crate::engagement::{engagement, Engagement};
use crate::report_links;
use crate::report_view::{view, visible, ModerationView, ReportView};
use crate::standing::full_before;
use crate::takedown::{self, Decided};
use crate::{anchor, guest, message_reports, reads, scope};

#[derive(Serialize, Deserialize, Debug)]
pub struct ReportInput {
    pub reason: String,
    pub description: String,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct ReportVoteInput {
    pub report: ActionHash,
    pub yes: bool,
}

pub(crate) fn decode(hash: &ActionHash) -> ExternResult<Option<(Record, Report)>> {
    let Some(record) = reads::record(hash)? else {
        return Ok(None);
    };
    let report = record.entry().to_app_option::<Report>().ok().flatten();
    Ok(report.map(|r| (record, r)))
}

/// The reports on `base` (the space, or one of its messages), oldest first.
pub(crate) fn reports_on(base: &ActionHash) -> ExternResult<Vec<(Record, Report)>> {
    let mut out = Vec::new();
    for seen in report_links::on(base, LinkTypes::Reports)? {
        if let Some(hash) = seen.target.into_action_hash() {
            if let Some(found) = decode(&hash)? {
                out.push(found);
            }
        }
    }
    out.sort_by_key(|(r, _)| migrate_origin::time(r));
    out.dedup_by(|a, b| a.0.action_address() == b.0.action_address());
    Ok(out)
}

/// web's `moderation_state` and active report for the space.
pub fn status() -> ExternResult<ModerationView> {
    let space = anchor()?;
    let found = reports_on(&space)?;
    if found.is_empty() {
        return Ok(visible());
    }
    match takedown::decided(&space, &found)? {
        Decided::Removed(view) => Ok(view),
        Decided::Ended(ended) => status_of(&found, &engagement()?, &ended),
    }
}

/// What `found` adds up to: a removing report wins; otherwise an open child abuse report, else
/// the earliest open one (web keeps one active report per item). `ended`: reports about an item
/// moderators put back.
pub(crate) fn status_of(
    found: &[(Record, Report)],
    e: &Engagement,
    ended: &BTreeSet<ActionHash>,
) -> ExternResult<ModerationView> {
    let mut active: Option<ReportView> = None;
    for (record, report) in found {
        if ended.contains(record.action_address()) {
            continue;
        }
        let v = view(record, report, e)?;
        if v.resolution == Resolution::Removed.id() {
            return Ok(ModerationView {
                state: "removed".into(),
                report: Some(v),
                ..visible()
            });
        }
        if v.resolution == Resolution::Dismissed.id() {
            continue;
        }
        let urgent = |v: &ReportView| v.reason == Reason::ChildAbuse.id();
        if active.as_ref().is_none_or(|a| urgent(&v) && !urgent(a)) {
            active = Some(v);
        }
    }
    let state = match active.as_ref().map(|v| v.resolution.as_str()) {
        Some("hidden") => "hidden",
        Some(_) => "under_review",
        None => "visible",
    };
    Ok(ModerationView {
        state: state.into(),
        report: active,
        ..visible()
    })
}

/// web's `submit_report` on the space: one active report per item.
pub fn submit(input: &ReportInput) -> ExternResult<ModerationView> {
    check_report(&input.reason, &input.description).map_err(|r| guest(&r))?;
    let space = anchor()?;
    let author = migrate_origin::action(must_get_action(space.clone())?.action()).author;
    if author == acting::me()? {
        return Err(guest("You can't report yourself"));
    }
    check_room(&status()?, input)?;
    let told = open(space, input, author)?;
    Ok(ModerationView { told, ..status()? })
}

/// One active report per item, but an open one for another reason never stands in the way of
/// telling moderators about child abuse.
pub(crate) fn check_room(now: &ModerationView, input: &ReportInput) -> ExternResult<()> {
    let urgent = Reason::ChildAbuse.id();
    match &now.report {
        Some(r) if now.state == "removed" || r.reason == urgent || input.reason != urgent => {
            Err(guest(ALREADY_OPEN))
        }
        _ => Ok(()),
    }
}

pub(crate) const ALREADY_OPEN: &str =
    "This is already being reviewed. Vote on that report instead.";

/// Write the report on `target`, list it there, and add the reporter's yes (web's). Child abuse
/// goes to the moderators at once: returns whom it was sent to.
pub(crate) fn open(
    target: ActionHash,
    input: &ReportInput,
    author: AgentPubKey,
) -> ExternResult<Vec<AgentPubKey>> {
    let me = acting::me()?;
    let report = Report {
        pass: None,
        target: target.clone(),
        reason: input.reason.clone(),
        description: input.description.trim().to_string(),
    };
    let hash = create_entry(EntryTypes::Report(report))?;
    create_link(target.clone(), hash.clone(), LinkTypes::Reports, ())?;
    create_link(
        hash.clone(),
        me,
        LinkTypes::ReportVotes,
        LinkTag::new(vec![YES]),
    )?;
    scope::touch()?;
    if input.reason == Reason::ChildAbuse.id() {
        return takedown::act::tell(target, hash, author);
    }
    Ok(Vec::new())
}

/// web's `vote_report`: yes or no on the open report of the space or of one of its messages;
/// a later vote replaces yours.
pub fn vote(input: &ReportVoteInput) -> ExternResult<ModerationView> {
    let Some((_, report)) = decode(&input.report)? else {
        return Err(guest("This report isn't here yet. Try again in a moment."));
    };
    let on_space = report.target == anchor()?;
    let current = if on_space {
        status()?
    } else {
        message_reports::status(&report.target)?
    };
    let Some(open) = current.report.filter(|r| r.id == input.report) else {
        return Err(guest("This report is already resolved."));
    };
    if open.resolution == Resolution::Removed.id() {
        return Err(guest("This report is already resolved."));
    }
    let me = acting::me()?;
    if !full_before(&me, sys_time()?)? {
        return Err(guest("Only full members vote on reports."));
    }
    let tag = if input.yes { YES } else { NO };
    create_link(
        input.report.clone(),
        me,
        LinkTypes::ReportVotes,
        LinkTag::new(vec![tag]),
    )?;
    scope::touch()?;
    if on_space {
        status()
    } else {
        message_reports::status(&report.target)
    }
}
