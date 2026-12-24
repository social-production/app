//! Voting, changing a vote and closing (ADR 0033, 0191).

use acting::{create_entry, create_link};
use hdk::prelude::*;
use project_integrity::{EntryTypes, LinkTypes, Outcome, Vote, VoteChoice};
use sp_governance::votes::next_change;
use sp_governance::Verdict;

use crate::calls;
use crate::count::count;
use crate::reads::{self, Found};
use crate::roll::Roll;
use crate::write::{guest, NOT_FULL};

/// Vote, or change your vote while nothing is decided: the new one names the one it replaces.
/// Saying the same again writes nothing.
pub fn vote(proposal: ActionHash, choice: VoteChoice) -> ExternResult<ActionHash> {
    let me = acting::me()?;
    let membership = voting_as(&me)?;
    let found = reads::proposal(&proposal)?
        .ok_or_else(|| guest("This proposal hasn't reached your node yet."))?;
    // Everyone votes but accounts found to be bots (ADR 0118), whose votes never count.
    if membership.is_some() && !calls::full_before(&me, found.at)? {
        return Err(guest(NOT_FULL));
    }
    let mut count = count(&found, &Roll::load()?)?;
    if count.decided.is_some() {
        return Err(guest("This vote has closed."));
    }
    let votes = count.votes(&proposal)?;
    votes.add(reads::my_votes(&proposal)?);
    let before = votes.of(&me);
    if let Some(same) = before.filter(|v| v.entry.choice == choice) {
        return Ok(same.hash.clone());
    }
    let change = next_change(before.map(|v| v.entry.change)).ok_or_else(|| {
        guest("You've changed this vote as often as you can. Your last vote counts.")
    })?;
    let hash = create_entry(EntryTypes::Vote(Vote {
        proposal: proposal.clone(),
        membership,
        choice,
        replaces: before.map(|v| v.hash.clone()),
        change,
        pass: None,
    }))?;
    create_link(
        proposal.clone(),
        hash.clone(),
        LinkTypes::ProposalToVotes,
        (),
    )?;
    close(&proposal, reads::my_votes(&proposal)?)?;
    Ok(hash)
}

/// The caller's membership to vote with; `None` on a #platform project, which takes anyone's vote
/// (ADR 0109, 0118).
fn voting_as(me: &AgentPubKey) -> ExternResult<Option<ActionHash>> {
    if let Some(membership) = calls::my_membership()? {
        return Ok(Some(membership));
    }
    let platform =
        calls::base_charter()?.is_some_and(|c| sp_scope::votes_open(&c.mode, &c.title, &c.tags));
    if !platform {
        return Err(guest("Join the project to vote."));
    }
    if !calls::full_before(me, sys_time()?)? {
        return Err(guest(NOT_FULL));
    }
    Ok(None)
}

/// An organizer's proposal passes without votes (ADR 0061).
pub(crate) fn decide_now(proposal: &ActionHash) -> ExternResult<ActionHash> {
    let outcome = Outcome {
        pass: None,
        proposal: proposal.clone(),
        votes: Vec::new(),
        passed: true,
        challenges: Vec::new(),
    };
    let hash = create_entry(EntryTypes::Outcome(outcome))?;
    create_link(
        proposal.clone(),
        hash.clone(),
        LinkTypes::ProposalToOutcomes,
        (),
    )?;
    Ok(hash)
}

/// Write the Outcome once the result is settled; returns the deciding one when it exists.
/// `mine` are the caller's votes, which the network may not show yet. The Outcome cites everyone's
/// latest vote, and the counted challenges, so integrity counts the same population (ADR 0040).
pub fn close(
    proposal_hash: &ActionHash,
    mine: Vec<Found<Vote>>,
) -> ExternResult<Option<ActionHash>> {
    let Some(proposal) = reads::proposal(proposal_hash)? else {
        return Ok(None);
    };
    let mut count = count(&proposal, &Roll::load()?)?;
    if let Some(decided) = &count.decided {
        return Ok(Some(decided.hash.clone()));
    }
    let mut ballots = std::mem::take(count.votes(proposal_hash)?);
    ballots.add(mine);
    // Integrity refuses an Outcome from before a vote it cites, so one written on a clock that is
    // ahead has to wait: it must not stop everyone else's.
    let votes = ballots.at(Some(sys_time()?));
    let passed = match count.tally(&votes).verdict() {
        Verdict::Open => return Ok(None),
        Verdict::Passed => true,
        Verdict::Rejected => false,
    };
    let outcome = Outcome {
        pass: None,
        proposal: proposal_hash.clone(),
        votes: votes.iter().map(|v| v.hash.clone()).collect(),
        passed,
        challenges: count.challenges,
    };
    let hash = create_entry(EntryTypes::Outcome(outcome))?;
    create_link(
        proposal_hash.clone(),
        hash.clone(),
        LinkTypes::ProposalToOutcomes,
        (),
    )?;
    Ok(Some(hash))
}
