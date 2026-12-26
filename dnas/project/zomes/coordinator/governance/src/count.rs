//! Where a proposal's count stands once challenges and changed votes are taken into account (ADR
//! 0040, 0191): the population N, the Outcome that decides it (if any), and who is still left out.

use std::collections::BTreeSet;

use hdk::prelude::*;
use project_integrity::{Outcome, Proposal, ProposalKind, Vote, VoteChoice};
use sp_governance::challenge::{added, deciding, in_time, window_end};
use sp_governance::{tally, Choice, Tally, Threshold, Verdict};

use crate::ballots::Ballots;
use crate::decide::Standing;
use crate::reads::{self, Found};
use crate::roll::Roll;

pub struct Count {
    /// The snapshot plus the members counted challenges add.
    pub population: u32,
    /// Members counted challenges added.
    pub added: u32,
    /// Challenges that count: in time, naming only memberships live when the proposal was made.
    pub challenges: Vec<ActionHash>,
    /// The earliest Outcome that cites every counted challenge and that everyone's latest vote
    /// from before it bears out. `None`: open (or reopened).
    pub decided: Option<Found<Outcome>>,
    /// When challenges stop counting (the window after the first Outcome), once there is one.
    pub window_end: Option<Timestamp>,
    /// Memberships from before the proposal that neither the snapshot nor a challenge counts.
    pub missing: Vec<ActionHash>,
    /// Its votes, once something needed them (an open proposal's aren't read to list decisions).
    votes: Option<Ballots>,
}

fn tally_of(votes: &[&Found<Vote>], population: u32) -> Tally {
    let choices: Vec<Choice> = votes
        .iter()
        .filter_map(|v| match v.entry.choice {
            VoteChoice::Yes => Some(Choice::Yes),
            VoteChoice::No => Some(Choice::No),
            VoteChoice::Neutral => None,
        })
        .collect();
    tally(&choices, population, Threshold::DEFAULT)
}

/// Whether `outcome` passed `p` without votes, as integrity accepts only for an organizer's
/// proposal (ADR 0061), a personal service creator's request settings (ADR 0076) and the
/// Network software's founding plan (ADR 0130).
pub fn unvoted(p: &Found<Proposal>, outcome: &Outcome) -> ExternResult<bool> {
    Ok(outcome.passed
        && outcome.votes.is_empty()
        && (matches!(p.entry.kind, ProposalKind::RequestSettings { .. })
            || project_integrity::organized()?
            || crate::founding::is_founding_plan(&p.entry.kind, &p.author, p.at)?))
}

/// The Outcomes that hold with `population` people: everyone's latest vote cast by then gives
/// the result they claim (ADR 0191). One written on votes that had been changed, or that a vote
/// which came late speaks against, decides nothing.
fn holding<'o>(
    p: &Found<Proposal>,
    outcomes: &'o [Found<Outcome>],
    votes: &Ballots,
    population: u32,
) -> ExternResult<Vec<&'o Found<Outcome>>> {
    let mut out = Vec::new();
    for o in outcomes {
        let claimed = if o.entry.passed {
            Verdict::Passed
        } else {
            Verdict::Rejected
        };
        if unvoted(p, &o.entry)? || tally_of(&votes.at(Some(o.at)), population).verdict() == claimed
        {
            out.push(o);
        }
    }
    Ok(out)
}

impl Count {
    /// The tally of `votes` against this count's population.
    pub fn tally(&self, votes: &[&Found<Vote>]) -> Tally {
        tally_of(votes, self.population)
    }

    /// The votes on `p`, which this counts.
    pub fn votes(&mut self, p: &ActionHash) -> ExternResult<&mut Ballots> {
        let read = match self.votes.take() {
            Some(read) => read,
            None => Ballots::read(p)?,
        };
        Ok(self.votes.insert(read))
    }

    /// The left-out members whose votes count (everyone but accounts found to be bots; ADR
    /// 0116, 0118): only they are worth a challenge.
    pub fn full_missing(
        &self,
        p: &Found<Proposal>,
        roll: &Roll,
        standing: &mut Standing,
    ) -> ExternResult<Vec<ActionHash>> {
        let mut out = Vec::new();
        for hash in &self.missing {
            if let Some(agent) = roll.member_at(hash, p.at) {
                if standing.full(agent, p.at)? {
                    out.push(hash.clone());
                }
            }
        }
        Ok(out)
    }

    /// Whether a challenge written now would still count.
    pub fn open_to_challenge(&self, now: Timestamp) -> bool {
        self.window_end.is_none_or(|end| now <= end)
    }
}

pub fn count(p: &Found<Proposal>, roll: &Roll) -> ExternResult<Count> {
    let to_u32 = |n: usize| u32::try_from(n).unwrap_or(u32::MAX);
    let members = p.entry.members.len();
    let outcomes = reads::outcomes(&p.hash)?;
    let votes = if outcomes.is_empty() {
        None
    } else {
        Some(Ballots::read(&p.hash)?)
    };
    let none = Ballots::default();
    let seen = votes.as_ref().unwrap_or(&none);
    let alone = roll.population(to_u32(members), p.at)?;
    let first = holding(p, &outcomes, seen, alone)?
        .first()
        .map(|o| o.at.as_micros());
    let mut snapshot = BTreeSet::new();
    for hash in &p.entry.members {
        snapshot.extend(roll.agent(hash)?);
    }
    let (counted, challenged) = challenges(p, roll, first)?;
    let added = added(&snapshot, challenged);
    let population = roll.population(to_u32(members + added.len()), p.at)?;
    let holding = holding(p, &outcomes, seen, population)?;
    let cited: Vec<(i64, BTreeSet<ActionHash>)> = holding
        .iter()
        .map(|o| {
            (
                o.at.as_micros(),
                o.entry.challenges.iter().cloned().collect(),
            )
        })
        .collect();
    let decided = deciding(&cited, &counted).map(|i| holding[i].hash.clone());
    let missing = missing(roll, p.at, &snapshot, &added)?;
    Ok(Count {
        population,
        added: to_u32(added.len()),
        challenges: counted.into_iter().collect(),
        decided: outcomes
            .into_iter()
            .find(|o| Some(&o.hash) == decided.as_ref()),
        window_end: first.map(|f| Timestamp::from_micros(window_end(f))),
        missing,
        votes,
    })
}

/// The challenges to `p` that count, and the members they name.
fn challenges(
    p: &Found<Proposal>,
    roll: &Roll,
    first: Option<i64>,
) -> ExternResult<(BTreeSet<ActionHash>, Vec<AgentPubKey>)> {
    let mut counted = BTreeSet::new();
    let mut challenged = Vec::new();
    for c in reads::challenges(&p.hash)? {
        if !in_time(first, c.at.as_micros()) {
            continue;
        }
        // A challenge naming someone who had already left is void as a whole, so the Outcome
        // citing the counted ones gets the same population from integrity.
        let named: Option<Vec<AgentPubKey>> = c
            .entry
            .omitted
            .iter()
            .map(|h| roll.member_at(h, p.at).cloned())
            .collect();
        if let Some(named) = named {
            counted.insert(c.hash);
            challenged.extend(named);
        }
    }
    Ok((counted, challenged))
}

/// Left out and challengeable: members active in the seven days before it opened whom its
/// count doesn't hold (ADR 0121: inactive members aren't counted, so aren't missing).
fn missing(
    roll: &Roll,
    at: Timestamp,
    snapshot: &BTreeSet<AgentPubKey>,
    added: &BTreeSet<AgentPubKey>,
) -> ExternResult<Vec<ActionHash>> {
    let left_out: Vec<(AgentPubKey, ActionHash)> = roll
        .members_at(at)
        .into_iter()
        .filter(|(agent, _)| !snapshot.contains(agent) && !added.contains(agent))
        .collect();
    if left_out.is_empty() {
        return Ok(Vec::new());
    }
    let agents = left_out.iter().map(|(a, _)| a.clone()).collect();
    let active: BTreeSet<AgentPubKey> = crate::calls::active_among(agents, at)?
        .into_iter()
        .collect();
    Ok(left_out
        .into_iter()
        .filter(|(agent, _)| active.contains(agent))
        .map(|(_, hash)| hash)
        .collect())
}
