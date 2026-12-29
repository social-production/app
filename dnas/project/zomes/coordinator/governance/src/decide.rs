//! Which proposals passed (ADR 0033, 0040). For each proposal with a deciding Outcome (the
//! earliest citing every counted challenge that the votes bear out, `count`), everyone's latest
//! vote from before it is recounted against the challenged population, leaving out voters found to
//! be bots when the proposal was made (ADR 0118); it passed only if that recount passes.

use std::collections::BTreeMap;

use hdk::prelude::*;
use project_integrity::{Proposal, Vote, VoteChoice};
use sp_governance::Verdict;

use crate::calls;
use crate::count::{count, unvoted};
use crate::reads::{self, Found};
use crate::roll::Roll;

/// A passed proposal, with its recounted (eligible) votes.
pub struct Decision {
    pub at: Timestamp,
    pub proposal: Found<Proposal>,
    pub yes: u32,
    pub no: u32,
    /// Who wrote the Outcome: the vote (or organizer) that closed it.
    pub closed_by: AgentPubKey,
}

/// Whose votes count (not bots, ADR 0118; not deactivated, ADR 0088). Each agent's standing
/// history is read from the directory cell once (`know` reads many in one call), then any
/// moment is answered here: a page used to ask the directory once per vote (ADR 0161).
#[derive(Default)]
pub struct Standing {
    known: BTreeMap<AgentPubKey, calls::History>,
    /// A directory without `standing_histories` (an older coordinator): asked per moment.
    fallback: BTreeMap<(AgentPubKey, Timestamp), bool>,
    gone: BTreeMap<AgentPubKey, Option<Timestamp>>,
    old_directory: bool,
}

impl Standing {
    /// Read these agents' histories now, in one call (those not known yet).
    pub fn know(&mut self, agents: impl IntoIterator<Item = AgentPubKey>) -> ExternResult<()> {
        if self.old_directory {
            return Ok(());
        }
        let missing: Vec<AgentPubKey> = agents
            .into_iter()
            .filter(|a| !self.known.contains_key(a))
            .collect::<std::collections::BTreeSet<_>>()
            .into_iter()
            .collect();
        if missing.is_empty() {
            return Ok(());
        }
        match calls::standing_histories(&missing) {
            Ok(found) if found.len() == missing.len() => {
                self.known.extend(missing.into_iter().zip(found));
            }
            _ => self.old_directory = true,
        }
        Ok(())
    }

    pub fn full(&mut self, agent: &AgentPubKey, at: Timestamp) -> ExternResult<bool> {
        self.know([agent.clone()])?;
        if let Some(h) = self.known.get(agent) {
            let micros = at.as_micros();
            let paused = h
                .paused
                .iter()
                .any(|(from, to)| *from <= micros && to.is_none_or(|t| micros < t));
            return Ok(h.gone.is_none_or(|d| d > at) && !paused);
        }
        let key = (agent.clone(), at);
        if let Some(full) = self.fallback.get(&key) {
            return Ok(*full);
        }
        let full = calls::full_before(agent, at)?;
        self.fallback.insert(key, full);
        Ok(full)
    }

    /// Whether something `agent` wrote at `at` counts: not after it deactivated (ADR 0088).
    pub fn before_leaving(&mut self, agent: &AgentPubKey, at: Timestamp) -> ExternResult<bool> {
        self.know([agent.clone()])?;
        let since = if let Some(h) = self.known.get(agent) {
            h.gone
        } else if let Some(since) = self.gone.get(agent) {
            *since
        } else {
            let since = calls::deactivated_since(agent)?;
            self.gone.insert(agent.clone(), since);
            since
        };
        Ok(since.is_none_or(|d| at < d))
    }
}

/// Those of `votes` by people not found to be bots when the proposal was made: the only ones a
/// decision is applied on (ADR 0033, 0118).
pub fn eligible<'v>(
    proposal: &Found<Proposal>,
    votes: Vec<&'v Found<Vote>>,
    standing: &mut Standing,
) -> ExternResult<Vec<&'v Found<Vote>>> {
    let mut eligible = Vec::new();
    for vote in votes {
        if standing.full(&vote.author, proposal.at)?
            && standing.before_leaving(&vote.author, vote.at)?
        {
            eligible.push(vote);
        }
    }
    Ok(eligible)
}

/// Passed proposals whose recount passes too, in the order they were decided.
pub fn passed(standing: &mut Standing, roll: &Roll) -> ExternResult<Vec<Decision>> {
    let mut passed = Vec::new();
    let proposals = reads::proposals()?;
    if proposals.is_empty() {
        return Ok(passed);
    }
    let organized = project_integrity::organized()?;
    let ends = if organized {
        calls::organizer_ends()?
    } else {
        BTreeMap::new()
    };
    // Everyone on the roll in one directory call; anyone else (a voter who left) on first use.
    standing.know(roll.agents())?;
    reads::ahead_of(&proposals)?;
    for proposal in proposals {
        let mut count = count(&proposal, roll)?;
        let decided = count.decided.as_ref().filter(|o| o.entry.passed);
        let Some((at, closed_by)) = decided.map(|o| (o.at, o.author.clone())) else {
            continue;
        };
        let vote_less = match &count.decided {
            Some(o) => unvoted(&proposal, &o.entry)?,
            None => false,
        };
        if vote_less {
            // What a removed organizer decided afterwards doesn't count (ADR 0073).
            if organized && calls::lapsed(&ends, proposal.entry.organizer.as_ref(), proposal.at) {
                continue;
            }
            passed.push(Decision {
                at,
                closed_by,
                yes: 0,
                no: 0,
                proposal,
            });
            continue;
        }
        let votes = std::mem::take(count.votes(&proposal.hash)?);
        let eligible = eligible(&proposal, votes.at(Some(at)), standing)?;
        if count.tally(&eligible).verdict() == Verdict::Passed {
            let tally = |c: VoteChoice| {
                u32::try_from(eligible.iter().filter(|v| v.entry.choice == c).count()).unwrap_or(0)
            };
            passed.push(Decision {
                at,
                closed_by,
                yes: tally(VoteChoice::Yes),
                no: tally(VoteChoice::No),
                proposal,
            });
        }
    }
    passed.sort_by_key(|d| d.at);
    Ok(passed)
}
