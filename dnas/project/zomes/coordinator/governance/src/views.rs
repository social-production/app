//! What the UI shows of a proposal's votes (web's request cards: counts, quorum, the viewer's
//! vote), shared by the proposal list and the plan board, plus its challenge state (ADR 0040).

use hdk::prelude::*;
use project_integrity::{Proposal, ProposalKind, VoteChoice};
use sp_governance::Verdict;

use crate::count::count;
use crate::decide::{eligible, Standing};
use crate::reads::{self, Found};
use crate::roll::Roll;

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct TallyView {
    pub yes: u32,
    pub no: u32,
    pub neutral: u32,
    /// The snapshot plus the members challenges added.
    pub population: u32,
    pub required: u32,
    /// "Open", "Passed" or "Rejected"; closed once a deciding Outcome exists.
    pub status: Verdict,
    pub closed_at: Option<Timestamp>,
    pub my_vote: Option<VoteChoice>,
    /// The votes already decide it but no deciding Outcome exists yet (a voter didn't see every
    /// vote, or a challenge reopened it). Any member's app then calls `close_proposal`.
    pub settled: bool,
    /// Members challenges added to the count.
    pub added: u32,
    /// The votes passed it, but not enough of them came from accounts that aren't bots, so
    /// nothing was applied (ADR 0033); shown as not passed.
    pub uncounted: bool,
    /// Members from before the proposal the count still leaves out, as this node sees them.
    pub missing: u32,
    /// Challenges count until then (48 h after the first Outcome); `None` while undecided.
    pub challenge_until: Option<Timestamp>,
    /// Someone is left out and a challenge would still count.
    pub can_challenge: bool,
}

pub fn tally_view(
    p: &Found<Proposal>,
    me: &AgentPubKey,
    roll: &Roll,
    standing: &mut Standing,
) -> ExternResult<TallyView> {
    let mut count = count(p, roll)?;
    let ballots = std::mem::take(count.votes(&p.hash)?);
    // Once it is decided the votes are locked: a vote changed afterwards isn't shown (ADR 0191).
    let votes = ballots.at(count.decided.as_ref().map(|o| o.at));
    let tally = count.tally(&votes);
    let now = sys_time()?;
    let tallied = |c: VoteChoice| {
        u32::try_from(votes.iter().filter(|v| v.entry.choice == c).count()).unwrap_or(0)
    };
    let missing = u32::try_from(count.full_missing(p, roll, standing)?.len()).unwrap_or(u32::MAX);
    let uncounted = match count.decided.as_ref() {
        Some(o) if o.entry.passed && !o.entry.votes.is_empty() => {
            let eligible = eligible(p, votes.clone(), standing)?;
            count.tally(&eligible).verdict() != Verdict::Passed
        }
        _ => false,
    };
    let status = match count.decided.as_ref() {
        None => Verdict::Open,
        Some(o) if o.entry.passed && !uncounted => Verdict::Passed,
        Some(_) => Verdict::Rejected,
    };
    Ok(TallyView {
        uncounted,
        yes: tallied(VoteChoice::Yes),
        no: tallied(VoteChoice::No),
        neutral: tallied(VoteChoice::Neutral),
        population: tally.population,
        required: tally.required,
        status,
        // As `close` counts: not yet a vote whose clock is ahead of this one.
        settled: count.decided.is_none()
            && count.tally(&ballots.at(Some(now))).verdict() != Verdict::Open,
        closed_at: count.decided.as_ref().map(|o| o.at),
        my_vote: votes
            .iter()
            .find(|v| &v.author == me)
            .map(|v| v.entry.choice),
        added: count.added,
        missing,
        challenge_until: count.window_end,
        can_challenge: missing > 0 && count.open_to_challenge(now),
    })
}

/// One proposal as the vote dock shows it.
#[derive(Serialize, Deserialize, Debug)]
pub struct ProposalView {
    pub id: ActionHash,
    pub author: AgentPubKey,
    pub kind: ProposalKind,
    pub created_at: Timestamp,
    pub yes: u32,
    pub no: u32,
    pub neutral: u32,
    pub population: u32,
    pub required: u32,
    pub status: Verdict,
    pub closed_at: Option<Timestamp>,
    pub my_vote: Option<VoteChoice>,
    pub settled: bool,
    pub added: u32,
    pub uncounted: bool,
    pub missing: u32,
    pub challenge_until: Option<Timestamp>,
    pub can_challenge: bool,
}

/// Every proposal except plans, links, software requests, asset decisions and batches (they
/// have their own boards), newest first.
pub fn list_proposals() -> ExternResult<Vec<ProposalView>> {
    listed(|k| {
        !matches!(
            k,
            ProposalKind::Plan(_)
                | ProposalKind::Link(_)
                | ProposalKind::Software(_)
                | ProposalKind::Asset(_)
                | ProposalKind::Batch(_)
                | ProposalKind::Arrival(_)
        )
    })
}

/// Asset decisions only (ADR 0136): the Assets tab and the fund and request sheets read them.
pub fn asset_decisions() -> ExternResult<Vec<ProposalView>> {
    listed(|k| matches!(k, ProposalKind::Asset(_)))
}

/// Produced batches and arrival votes (ADR 0141, 0142): the stock card reads them.
pub fn batch_decisions() -> ExternResult<Vec<ProposalView>> {
    listed(|k| matches!(k, ProposalKind::Batch(_) | ProposalKind::Arrival(_)))
}

fn listed(keep: impl Fn(&ProposalKind) -> bool) -> ExternResult<Vec<ProposalView>> {
    let mut kept = reads::proposals()?;
    kept.retain(|p| keep(&p.entry.kind));
    // Most spaces have nothing to list: then nobody needs to know who the members are.
    if kept.is_empty() {
        return Ok(Vec::new());
    }
    let me = acting::me()?;
    let roll = Roll::load()?;
    // One for the whole list: each proposal used to ask about the same voters again.
    let mut standing = Standing::default();
    let mut out = Vec::new();
    reads::ahead_of(&kept)?;
    for p in kept {
        let t = tally_view(&p, &me, &roll, &mut standing)?;
        out.push(ProposalView {
            id: p.hash,
            author: p.author,
            kind: p.entry.kind,
            created_at: p.at,
            yes: t.yes,
            no: t.no,
            neutral: t.neutral,
            population: t.population,
            required: t.required,
            status: t.status,
            closed_at: t.closed_at,
            my_vote: t.my_vote,
            settled: t.settled,
            added: t.added,
            uncounted: t.uncounted,
            missing: t.missing,
            challenge_until: t.challenge_until,
            can_challenge: t.can_challenge,
        });
    }
    out.reverse();
    Ok(out)
}
