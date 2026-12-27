//! How many people a report is measured against (ADR 0071 "Audience").

use std::collections::BTreeSet;

use discussion_integrity::LinkTypes;
use hdk::prelude::*;
use sp_moderation::popularity_score;

use crate::{anchor, report_links, scope, takedown};

/// The item's audience and popularity, as web's `electorate_size_for_target` and
/// `load_target_engagement` (members, commenters and signallers; ADR 0071 "Audience").
#[derive(Clone)]
pub(crate) struct Engagement {
    pub author: AgentPubKey,
    pub created_at: i64,
    pub members: u32,
    pub commenters: u32,
    pub signallers: u32,
    pub score: u32,
    /// Whether moderators can see it (the commons); a private space's members decide alone.
    pub public: bool,
}

#[derive(Deserialize, Debug)]
struct SignalCounts {
    demand: u32,
    opposition: u32,
}

pub(crate) fn engagement() -> ExternResult<Engagement> {
    let space = anchor()?;
    let charter = must_get_valid_record(space.clone())?;
    let members: Vec<ActionHash> = scope::call_project("member_snapshot")?;
    let signals: SignalCounts = scope::call_project("signal_counts")?;
    let author = migrate_origin::author(&charter);
    let commenters: BTreeSet<AgentPubKey> = report_links::on(&space, LinkTypes::ChatMessages)?
        .into_iter()
        .map(|s| s.author)
        .filter(|a| *a != author)
        .collect();
    let signallers = signals.demand + signals.opposition;
    let commenters = count(commenters.len());
    Ok(Engagement {
        author,
        created_at: migrate_origin::time(&charter).as_micros(),
        members: count(members.len()),
        commenters,
        signallers,
        score: popularity_score(signallers, commenters),
        public: takedown::facts()?.public,
    })
}

pub(crate) fn count(n: usize) -> u32 {
    u32::try_from(n).unwrap_or(u32::MAX)
}
