//! Proposing (voting and closing are `vote_write`). Each check fails early with a readable reason where
//! integrity (or the apply-time rules, ADR 0033) would not accept the result.

use acting::{create_entry, create_link};
use hdk::prelude::*;
use project_integrity::{EntryTypes, LinkTypes, Proposal, ProposalKind, VoteChoice};

use crate::decide::Standing;
use crate::roll::Roll;
use crate::vote_write::{decide_now, vote};
use crate::{applied, apply, calls, link_write, moves, plan_write, software, voters};

/// Why someone can't propose or vote: only an account found to be a bot (ADR 0118).
pub const NOT_FULL: &str =
    "A community review found this account is a bot, so it can't vote or propose.";

pub fn guest(message: impl Into<String>) -> WasmError {
    wasm_error!(WasmErrorInner::Guest(message.into()))
}

/// Help requests, threads and posts have no lifecycle, plans or links (ADR 0067, 0070).
fn takes_proposals() -> ExternResult<()> {
    match calls::base_charter()?.map(|c| c.mode) {
        Some(m) if m == sp_help::MODE => Err(guest("Requests don't take proposals.")),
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
    // Checking a move or a plan reads every decision so far. One list after another, that is
    // several trips each on a phone (28 Dec 2026: 40 s until a vote had started).
    if matches!(
        kind,
        ProposalKind::Phase { .. } | ProposalKind::Return { .. } | ProposalKind::Plan(_)
    ) {
        crate::reads::only_reading();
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
    let mode = applied::applied()?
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
    crate::reads::now_writing();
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
