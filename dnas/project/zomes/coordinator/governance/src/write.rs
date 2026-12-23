//! Proposing, voting, closing and challenging. Each fails early with a readable reason where
//! integrity (or the apply-time rules, ADR 0033) would not accept the result.

use acting::{create_entry, create_link, query};
use hdk::prelude::*;
use project_integrity::{EntryTypes, LinkTypes, Outcome, Proposal, ProposalKind, Vote, VoteChoice};
use sp_governance::Verdict;

use crate::apply;
use crate::count::count;
use crate::decide::Standing;
use crate::reads::{self, Found};
use crate::roll::Roll;
use crate::{calls, link_write, moves, plan_write, software, voters};

/// Why someone can't propose or vote: only an account found to be a bot (ADR 0118).
pub const NOT_FULL: &str =
    "A community review found this account is a bot, so it can't vote or propose.";

pub fn guest(message: impl Into<String>) -> WasmError {
    wasm_error!(WasmErrorInner::Guest(message.into()))
}

/// Help requests, threads and posts have no lifecycle, plans or links (ADR 0067, 0070).
fn takes_proposals() -> ExternResult<()> {
    match calls::base_charter()?.map(|c| c.mode) {
        Some(m) if m == sp_help::MODE => Err(guest("Help requests don't take proposals.")),
        Some(m) if sp_discussion::is_discussion(&m) => {
            Err(guest("Threads and posts don't take proposals."))
        }
        _ => Ok(()),
    }
}

pub fn propose(kind: ProposalKind) -> ExternResult<ActionHash> {
    takes_proposals()?;
    if let ProposalKind::Link(link) = kind {
        return link_write::propose(link);
    }
    if let ProposalKind::Asset(motion) = kind {
        if motion.mirrored() {
            return crate::asset_write::propose(motion);
        }
        if let project_integrity::AssetMotion::Transfer { asset, to } = &motion {
            calls::check_transfer(asset, to)?;
        }
        return propose_member(ProposalKind::Asset(motion));
    }
    if let ProposalKind::Arrival(a) = &kind {
        crate::stock::check_arrival(a)?;
    }
    if let ProposalKind::Batch(batch) = &kind {
        if let Some(mirror) = crate::stock::file(batch.clone())? {
            return Ok(mirror);
        }
    }
    propose_member(kind)
}

fn propose_member(kind: ProposalKind) -> ExternResult<ActionHash> {
    let membership =
        calls::my_membership()?.ok_or_else(|| guest("Join the project to propose changes."))?;
    let charter =
        calls::base_charter()?.ok_or_else(|| guest("This project has no charter yet."))?;
    // What the space is now: a proposal's plan may have given it its type (ADR 0059).
    let mode = apply::applied()?
        .mode
        .unwrap_or_else(|| charter.mode.clone());
    accepts(&mode, &kind)?;
    let saved = saves_at_once(&mode)?;
    // Organizer-controlled events (ADR 0061): only organizers propose, and it applies at once.
    let organized = project_integrity::organized()?;
    let organizer =
        if organized {
            calls::my_organizer_role()?.ok_or_else(|| {
            guest("Only the creator or co-organizers can manage this organizer-controlled event.")
        })?
        .grant()
        } else {
            None
        };
    let roll = Roll::load()?;
    let now = sys_time()?;
    let votes = !(organized || saved);
    let mut standing = Standing::default();
    if votes && !standing.full(&acting::me()?, now)? {
        return Err(guest(NOT_FULL));
    }
    // The Network software's founding plan passes at once (ADR 0130).
    let founding = crate::founding::filing(&kind)?;
    let kind = prepare(kind, &roll, founding)?;
    // The proposer's own Yes comes with the proposal (web's proposer vote). Plans are assessed
    // first; returns and software requests are opened without one, as on web (`revert.py`,
    // `projects/software`); their authors vote like everyone else.
    let proposer_votes = !matches!(
        kind,
        ProposalKind::Plan(_) | ProposalKind::Return { .. } | ProposalKind::Software(_)
    );
    let members = voters::snapshot(&roll, Some(&membership), now, &mut standing, votes)?;
    let hash = create_entry(EntryTypes::Proposal(Proposal {
        pass: None,
        space: space_scope::current()?,
        kind,
        membership: Some(membership),
        members,
        organizer,
    }))?;
    create_link(space_scope::base()?, hash.clone(), LinkTypes::Proposals, ())?;
    if organized || saved || founding {
        decide_now(&hash)?;
    } else if proposer_votes {
        vote(hash.clone(), VoteChoice::Yes)?;
    }
    Ok(hash)
}

/// web's checks before a phase move, plan, return or software request is filed; a phase move
/// cites the current leading plan.
fn prepare(kind: ProposalKind, roll: &Roll, founding: bool) -> ExternResult<ProposalKind> {
    Ok(match kind {
        ProposalKind::Phase { to, reason, .. } => {
            if reason.trim().is_empty() {
                return Err(guest("Add a reason before submitting this phase change."));
            }
            let state = apply::state(&mut Standing::default(), roll)?;
            let plan = moves::check_phase_move(&state, &to)?;
            ProposalKind::Phase { to, plan, reason }
        }
        ProposalKind::Plan(plan) => {
            let state = apply::state(&mut Standing::default(), roll)?;
            ProposalKind::Plan(plan_write::prepare(&state, plan, founding)?)
        }
        ProposalKind::Return { to, reason } => {
            let state = apply::state(&mut Standing::default(), roll)?;
            moves::check_return(&state, &to, &reason, roll)?;
            ProposalKind::Return { to, reason }
        }
        ProposalKind::Convert { reason } => {
            let state = apply::state(&mut Standing::default(), roll)?;
            moves::check_convert(&state, &reason, roll)?;
            ProposalKind::Convert { reason }
        }
        ProposalKind::Software(request) => {
            software::check(&request)?;
            ProposalKind::Software(request)
        }
        other => other,
    })
}

/// A personal service's creator saves its request settings at once (ADR 0076); nobody else
/// changes them (`accepts` lets only those through).
fn saves_at_once(mode: &str) -> ExternResult<bool> {
    let saved = mode == "personal-service";
    if saved && calls::base_creator()? != Some(acting::me()?) {
        return Err(guest(
            "Only the service creator can update personal service request settings",
        ));
    }
    Ok(saved)
}

/// Personal services take no proposals; channels and communities take removals but keep
/// their handle (ADR 0068).
fn accepts(mode: &str, kind: &ProposalKind) -> ExternResult<()> {
    let settings = matches!(kind, ProposalKind::RequestSettings { .. });
    if mode == "personal-service" && !settings {
        return Err(guest("Personal services don't take proposals."));
    }
    if mode == sp_governance::phases::PROPOSAL
        && matches!(
            kind,
            ProposalKind::RequestSettings { .. } | ProposalKind::Software(_)
        )
    {
        return Err(guest(
            "A proposal takes this once its plan has made it a project or a service.",
        ));
    }
    project_integrity::check_scope_kind(mode, kind).map_err(guest)
}

pub fn vote(proposal: ActionHash, choice: VoteChoice) -> ExternResult<ActionHash> {
    let me = acting::me()?;
    let membership = calls::my_membership()?;
    if membership.is_none() {
        // A #platform project takes anyone's vote (ADR 0109, 0118).
        let platform = calls::base_charter()?
            .is_some_and(|c| sp_scope::votes_open(&c.mode, &c.title, &c.tags));
        if !platform {
            return Err(guest("Join the project to vote."));
        }
        if !calls::full_before(&me, sys_time()?)? {
            return Err(guest(NOT_FULL));
        }
    }
    if reads::votes(&proposal)?.iter().any(|v| v.author == me) || voted_locally(&proposal)? {
        return Err(guest("You've already voted on this."));
    }
    let found = reads::proposal(&proposal)?
        .ok_or_else(|| guest("This proposal hasn't reached your node yet."))?;
    // Everyone votes but accounts found to be bots (ADR 0118), whose votes never count.
    if membership.is_some() && !calls::full_before(&me, found.at)? {
        return Err(guest(NOT_FULL));
    }
    if count(&found, &Roll::load()?)?.decided.is_some() {
        return Err(guest("This vote has closed."));
    }
    let hash = create_entry(EntryTypes::Vote(Vote {
        proposal: proposal.clone(),
        membership,
        choice,
        pass: None,
    }))?;
    create_link(
        proposal.clone(),
        hash.clone(),
        LinkTypes::ProposalToVotes,
        (),
    )?;
    close(&proposal, reads::found::<Vote>(hash.clone())?)?;
    Ok(hash)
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

/// Own chain: a vote just written may not be visible on the network yet.
fn voted_locally(proposal: &ActionHash) -> ExternResult<bool> {
    let votes = EntryType::App(project_integrity::UnitEntryTypes::Vote.try_into()?);
    let mine = query(
        ChainQueryFilter::new()
            .entry_type(votes)
            .include_entries(true),
    )?;
    Ok(mine
        .iter()
        .filter_map(|r| r.entry().to_app_option::<Vote>().ok().flatten())
        .any(|v| &v.proposal == proposal))
}

/// Write the Outcome once the result is settled; returns the deciding one when it exists.
/// `fresh` is a vote just written here, which the network may not show yet. The Outcome cites
/// the counted challenges, so integrity counts the same population (ADR 0040).
pub fn close(
    proposal_hash: &ActionHash,
    fresh: Option<Found<Vote>>,
) -> ExternResult<Option<ActionHash>> {
    let Some(proposal) = reads::proposal(proposal_hash)? else {
        return Ok(None);
    };
    let count = count(&proposal, &Roll::load()?)?;
    if let Some(decided) = count.decided {
        return Ok(Some(decided.hash));
    }
    let mut votes = reads::votes(proposal_hash)?;
    if let Some(v) = fresh.filter(|f| votes.iter().all(|v| v.author != f.author)) {
        votes.push(v);
    }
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
