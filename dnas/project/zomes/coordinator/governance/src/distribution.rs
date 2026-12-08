//! Claiming a share of what a Distribution plan shares out, and the queue or draw every
//! member's app works out the same way (LAUNCH §6, ADR 0141). Claims open when the project
//! moves into Activity citing the plan: that is when it is made and shared out. Each claim is
//! tagged with that move's outcome, so a later run of the activity starts a fresh round.

use std::collections::BTreeSet;

use hdk::prelude::*;
use project_integrity::{Distribution, LinkTypes, ProposalKind};
use sp_distribution::{after, check_terms, claim_open, outcome, seed_from, Claim, Outcome, Round};
use sp_governance::phases::Phase;
use sp_governance::plans::PlanKind;

use crate::apply::{self, Standing, State};
use crate::reads;
use crate::roll::Roll;

/// A wire view: its flags are independent facts the UI reads, not a state machine.
#[allow(clippy::struct_excessive_bools)]
#[derive(Serialize, Deserialize, Debug)]
pub struct DistributionView {
    pub plan: ActionHash,
    pub rule: String,
    pub item: String,
    pub quantity: Option<u32>,
    /// Minutes after the activity starts that claims close and a lottery is drawn.
    pub closes_after: Option<u32>,
    pub draw_after: Option<u32>,
    /// When this round's activity started, and so when claims close and the draw: none
    /// until the project moves into Activity with this plan.
    pub started: Option<Timestamp>,
    pub closes: Option<Timestamp>,
    pub draw: Option<Timestamp>,
    pub rotation: bool,
    /// Whether members approved the plan.
    pub approved: bool,
    /// Whether the project is in Activity with this plan now: claims are taken only then.
    pub active: bool,
    /// Everyone whose claim counts this round, in the order they are served.
    pub order: Vec<AgentPubKey>,
    /// How many from the front of `order` get one.
    pub given: usize,
    /// False until a lottery is drawn.
    pub decided: bool,
    /// Who missed out on the project's previous distribution (they go first with rotation).
    pub missed: Vec<AgentPubKey>,
    /// Whether the caller has a claim in this round.
    pub claimed: bool,
}

/// Each passed move into Activity that cites a plan: (plan, its outcome, when).
pub fn starts(decisions: &[crate::decide::Decision]) -> Vec<(ActionHash, ActionHash, Timestamp)> {
    decisions
        .iter()
        .filter_map(|d| match &d.proposal.entry.kind {
            ProposalKind::Phase {
                to,
                plan: Some(plan),
                ..
            } if to == Phase::P5.id() => Some((plan.clone(), d.outcome.clone(), d.at)),
            _ => None,
        })
        .collect()
}

/// The latest start of `plan`'s activity: (its outcome, when).
fn start_of(state: &State, plan: &ActionHash) -> Option<(ActionHash, Timestamp)> {
    state
        .starts
        .iter()
        .rev()
        .find(|(p, _, _)| p == plan)
        .map(|(_, o, at)| (o.clone(), *at))
}

/// The round `plan` is in now, if its activity has started and the project is still in it.
fn current(plan: &ActionHash) -> ExternResult<Option<ActionHash>> {
    let state = apply::state(&mut Standing::default(), &Roll::load()?)?;
    let latest = state.starts.last().filter(|(p, _, _)| p == plan);
    Ok(latest
        .filter(|_| state.phase() == Phase::P5)
        .map(|(_, o, _)| o.clone()))
}

fn tag(outcome: &ActionHash) -> LinkTag {
    LinkTag::new(outcome.get_raw_39().to_vec())
}

fn not_open() -> WasmError {
    wasm_error!(WasmErrorInner::Guest(
        "Shares open when the project's activity starts.".into()
    ))
}

/// Claim a share for yourself; integrity checks the plan's rule takes claims now.
pub fn claim(plan: ActionHash) -> ExternResult<ActionHash> {
    let round = current(&plan)?.ok_or_else(not_open)?;
    let me = agent_info()?.agent_initial_pubkey;
    if mine(&plan, &round)?.next().is_some() {
        return Err(wasm_error!(WasmErrorInner::Guest(
            "You already asked for a share.".into()
        )));
    }
    create_link(plan, me, LinkTypes::Claims, tag(&round))
}

/// Withdraw your claim this round, while the rule still lets you.
pub fn withdraw(plan: ActionHash) -> ExternResult<()> {
    let round = current(&plan)?.ok_or_else(not_open)?;
    for link in mine(&plan, &round)? {
        delete_link(link.create_link_hash, GetOptions::default())?;
    }
    Ok(())
}

fn mine(plan: &ActionHash, round: &ActionHash) -> ExternResult<impl Iterator<Item = Link>> {
    let me = agent_info()?.agent_initial_pubkey;
    Ok(claims(plan, round)?
        .into_iter()
        .filter(move |l| l.author == me))
}

/// The claims made in the round `round` started.
fn claims(plan: &ActionHash, round: &ActionHash) -> ExternResult<Vec<Link>> {
    let tag = tag(round);
    Ok(get_links(
        LinkQuery::try_new(plan.clone(), LinkTypes::Claims)?,
        GetStrategy::default(),
    )?
    .into_iter()
    .filter(|l| l.tag == tag)
    .collect())
}

fn rule_of(plan: &ActionHash) -> ExternResult<Option<Distribution>> {
    let Some(p) = reads::proposal(plan)? else {
        return Ok(None);
    };
    let ProposalKind::Plan(found) = p.entry.kind else {
        return Ok(None);
    };
    Ok(found
        .distribution
        .filter(|d| check_terms(&d.terms()).is_ok()))
}

/// The plan's round that started at `start`.
fn round(d: &Distribution, start: Timestamp) -> Option<Round> {
    let rule = check_terms(&d.terms()).ok()?;
    let start = start.as_micros();
    Some(Round {
        rule,
        start,
        quantity: d.quantity,
        closes: after(start, d.closes_after),
        draw: after(start, d.draw_after),
        rotation: d.rotation,
    })
}

/// The round's outcome now, with who missed out last time first if it rotates.
fn worked_out(
    plan: &ActionHash,
    started: &ActionHash,
    round: &Round,
    missed: &BTreeSet<AgentPubKey>,
) -> ExternResult<Outcome<AgentPubKey>> {
    let links = claims(plan, started)?;
    let list: Vec<Claim<AgentPubKey>> = links
        .iter()
        .filter(|l| l.target.clone().into_agent_pub_key().as_ref() == Some(&l.author))
        .map(|l| Claim {
            who: l.author.clone(),
            at: l.timestamp.as_micros(),
        })
        .collect();
    let seed = seed_from(
        links
            .iter()
            .filter(|l| {
                claim_open(
                    round.rule,
                    round.start,
                    round.closes,
                    l.timestamp.as_micros(),
                )
            })
            .map(|l| l.create_link_hash.get_raw_39().to_vec())
            .collect(),
    );
    Ok(outcome(round, &list, missed, seed, sys_time()?.as_micros()))
}

/// Who missed out on the distribution whose activity started just before `before`, if any.
/// Its own rotation isn't replayed, so this looks back one round only.
fn missed_before(state: &State, before: Timestamp) -> ExternResult<BTreeSet<AgentPubKey>> {
    for (plan, started, at) in state.starts.iter().rev().filter(|(_, _, at)| *at < before) {
        let Some(r) = rule_of(plan)?.and_then(|d| round(&d, *at)) else {
            continue;
        };
        let o = worked_out(plan, started, &r, &BTreeSet::new())?;
        return Ok(if o.decided {
            o.order.into_iter().skip(o.given).collect()
        } else {
            BTreeSet::new()
        });
    }
    Ok(BTreeSet::new())
}

pub fn view(plan: ActionHash) -> ExternResult<Option<DistributionView>> {
    let Some(d) = rule_of(&plan)? else {
        return Ok(None);
    };
    let state = apply::state(&mut Standing::default(), &Roll::load()?)?;
    let approved = state
        .approved
        .iter()
        .any(|a| a.kind == PlanKind::Distribution && a.hash == plan);
    let start = start_of(&state, &plan);
    let active =
        state.phase() == Phase::P5 && state.starts.last().is_some_and(|(p, _, _)| *p == plan);
    let r = start.as_ref().and_then(|(_, at)| round(&d, *at));
    let missed = match &start {
        Some((_, at)) if d.rotation => missed_before(&state, *at)?,
        _ => BTreeSet::new(),
    };
    let (o, claimed) = match (&start, &r) {
        (Some((started, _)), Some(r)) => (
            worked_out(&plan, started, r, &missed)?,
            mine(&plan, started)?.next().is_some(),
        ),
        _ => (empty(), false),
    };
    let at = |m: Option<i64>| m.map(Timestamp::from_micros);
    Ok(Some(DistributionView {
        approved,
        active,
        claimed,
        started: start.map(|(_, at)| at),
        closes: at(r.and_then(|r| r.closes)),
        draw: at(r.and_then(|r| r.draw)),
        plan,
        rule: d.rule,
        item: d.item,
        quantity: d.quantity,
        closes_after: d.closes_after,
        draw_after: d.draw_after,
        rotation: d.rotation,
        order: o.order,
        given: o.given,
        decided: o.decided,
        missed: missed.into_iter().collect(),
    }))
}

fn empty() -> Outcome<AgentPubKey> {
    Outcome {
        order: Vec::new(),
        given: 0,
        decided: false,
    }
}
