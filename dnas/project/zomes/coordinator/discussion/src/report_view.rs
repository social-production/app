//! One report as the app shows it (ADR 0071): its votes replayed, with the bars they are measured
//! against.

use std::collections::{BTreeMap, BTreeSet};

use discussion_integrity::{LinkTypes, Report};
use hdk::prelude::*;
use sp_moderation::{
    audience, replay, replay_private, Ballot, People, Reason, Resolution, Thresholds,
    PUBLIC_VOTERS_MIN, YES,
};

use crate::engagement::{count, Engagement};
use crate::report_links::{self, Seen};
use crate::standing::full_before;
use crate::takedown;

/// web's `ContentReportSummary` for one report, with the bars it is measured against.
#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct ReportView {
    pub id: ActionHash,
    pub reporter: AgentPubKey,
    pub reason: String,
    pub description: String,
    pub created_at: Timestamp,
    /// web's resolution id: `open`, `under_review`, `hidden`, `removed` or `dismissed`.
    pub resolution: String,
    pub yes: u32,
    pub no: u32,
    /// The caller's latest vote, counted or not.
    pub mine: Option<bool>,
    pub audience: u32,
    pub delete_quorum: u32,
    pub hide_quorum: u32,
    /// Whole percentages.
    pub delete_share: u32,
    pub hide_share: u32,
}

/// What the space's reports add up to: web's moderation state and the report to show.
#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct ModerationView {
    /// `visible`, `under_review`, `hidden` or `removed`.
    pub state: String,
    /// The removing report, else the earliest still open; `None` when nothing is open.
    pub report: Option<ReportView>,
    /// Who removed it, when a moderator did alone (ADR 0184).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub removal: Option<RemovalView>,
    /// The moderators a new child abuse report was sent to, for the reporter's app to wake.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub told: Vec<AgentPubKey>,
}

/// A moderator's removal, as the note in the item's place shows it.
#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct RemovalView {
    pub id: ActionHash,
    pub by: AgentPubKey,
    pub at: Timestamp,
}

pub(crate) fn visible() -> ModerationView {
    ModerationView {
        state: "visible".into(),
        report: None,
        removal: None,
        told: Vec::new(),
    }
}

/// The votes that count, and the caller's latest, counted or not.
fn counted(
    votes: &[Seen],
    e: &Engagement,
) -> ExternResult<(Vec<Ballot<AgentPubKey>>, Option<bool>)> {
    let me = acting::me()?;
    let mut full: BTreeMap<(AgentPubKey, Timestamp), bool> = BTreeMap::new();
    let mut ballots = Vec::new();
    let mut mine = None;
    for v in votes.iter().filter(|v| v.author != e.author) {
        let yes = v.tag.as_slice() == [YES];
        if v.author == me {
            mine = Some(yes);
        }
        let key = (v.author.clone(), v.at);
        let counted = match full.get(&key) {
            Some(known) => *known,
            None => *full.entry(key).or_insert(full_before(&v.author, v.at)?),
        };
        if counted {
            ballots.push(Ballot {
                at: v.at.as_micros(),
                voter: v.author.clone(),
                yes,
            });
        }
    }
    Ok((ballots, mine))
}

pub(crate) fn view(record: &Record, report: &Report, e: &Engagement) -> ExternResult<ReportView> {
    let reason = Reason::parse(&report.reason).unwrap_or(Reason::Spam);
    let votes: Vec<Seen> = report_links::on(record.action_address(), LinkTypes::ReportVotes)?;
    let (ballots, mine) = counted(&votes, e)?;
    let voters: BTreeSet<&AgentPubKey> = ballots.iter().map(|b| &b.voter).collect();
    let answered = count(voters.len());
    let people = People {
        audience: audience(e.members, e.commenters, e.signallers, answered),
        voters: if reason == Reason::ChildAbuse {
            voters_there(e, answered, migrate_origin::time(record))?
        } else {
            0 // only child abuse is hidden by this number
        },
    };
    let mut out = if e.public {
        replay(reason, people, e.score, e.created_at, &ballots)
    } else {
        replay_private(reason, people, e.score, e.created_at, &ballots)
    };
    let now = sys_time()?.as_micros();
    let age = sp_moderation::age_days(e.created_at, now);
    let mut t = Thresholds::at(reason, people, age, e.score);
    if !e.public {
        t = t.in_private();
    } else if takedown::is_child_abuse(report)
        && out.resolution.active()
        && takedown::cleared(migrate_origin::time(record), &votes)?
    {
        out.resolution = Resolution::Dismissed;
    }
    Ok(ReportView {
        id: record.action_address().clone(),
        reporter: migrate_origin::author(record),
        reason: report.reason.clone(),
        description: report.description.clone(),
        created_at: migrate_origin::time(record),
        resolution: out.resolution.id().to_string(),
        yes: out.yes,
        no: out.no,
        mine,
        audience: t.audience,
        delete_quorum: t.delete_quorum,
        hide_quorum: t.hide_quorum,
        delete_share: t.delete_share,
        hide_share: t.hide_share,
    })
}

/// How many people can vote on a report there, without the author, which says how many reports hide
/// the item (`sp_moderation::reports_to_hide`). In a private space that is its other members. In
/// public anybody can: those active in the network in the week before the report, or all who had
/// to do with the item if they are more. The moment is fixed, so every reader counts the same.
fn voters_there(e: &Engagement, answered: u32, reported: Timestamp) -> ExternResult<u32> {
    let near = e.members.saturating_sub(1).max(answered);
    if !e.public {
        return Ok(near);
    }
    let active: Vec<u32> = takedown::directory("weekly_active_many", vec![reported])?;
    let active = active.first().copied().unwrap_or_default();
    Ok(near
        .max(e.commenters)
        .max(e.signallers)
        .max(active.saturating_sub(1))
        .max(PUBLIC_VOTERS_MIN))
}

/// A removed item's report. The item's own entry may be erased, so this needs only its action.
pub(crate) fn bare_view(record: &Record, report: &Report) -> ExternResult<ReportView> {
    let (author, at) = acting::writer_of(&report.target)?;
    let e = Engagement {
        author,
        created_at: at.as_micros(),
        members: 0,
        commenters: 0,
        signallers: 0,
        score: 0,
        // Nothing to ask the moderators about: they removed it.
        public: false,
    };
    view(record, report, &e)
}
