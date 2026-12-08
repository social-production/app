//! The standing interest list on a Distribution plan and the hand-outs that serve it (LAUNCH
//! §6, ADR 0141, owner 9 Dec). People say "I'd like one" any time once the plan is approved
//! and stay on the list until someone ticks them off at a hand-out (an activity on a stage of
//! the distribution plan). Each hand-out serves the list by the plan's rule, and every
//! member's app works out the same queue or draw (`handout`).

use hdk::prelude::*;
use project_integrity::{Activity, LinkTypes, ProposalKind, UnitEntryTypes, HAND_OUT_STAGE};
use sp_governance::plans::PlanKind;

use crate::apply::{self, Standing};
use crate::reads::{self, Found};
use crate::roll::Roll;
use crate::ticks::{ticks, Tick};

pub use crate::handout::{view, DistributionView};

fn guest(message: &str) -> WasmError {
    wasm_error!(WasmErrorInner::Guest(message.into()))
}

/// Every `Claims` link on the plan: the list's raw material.
pub fn claims(plan: &ActionHash) -> ExternResult<Vec<Link>> {
    get_links(
        LinkQuery::try_new(plan.clone(), LinkTypes::Claims)?,
        GetStrategy::default(),
    )
}

/// The project's hand-outs (activities on a stage of the distribution plan), soonest first.
pub fn hand_outs() -> ExternResult<Vec<Found<Activity>>> {
    let all = reads::linked::<Activity>(
        space_scope::base()?,
        LinkTypes::Activities,
        UnitEntryTypes::Activity,
    )?;
    let mut out = Vec::new();
    for a in all {
        let stage = a.entry.plan_stage.as_deref().unwrap_or_default();
        if stage.starts_with(HAND_OUT_STAGE) && reads::in_space(&a.entry.membership)? {
            out.push(a);
        }
    }
    out.sort_by_key(|a| (a.entry.starts_at, a.hash.clone()));
    Ok(out)
}

/// The claims still on the list: no standing tick took their author off after them, except
/// at `except` (a hand-out's own ticks don't take people off its own queue).
pub fn waiting<'a>(
    claims: &'a [Link],
    ticks: &[Tick],
    except: Option<&ActionHash>,
) -> Vec<&'a Link> {
    claims
        .iter()
        .filter(|c| c.target.clone().into_agent_pub_key().as_ref() == Some(&c.author))
        .filter(|c| {
            !ticks.iter().any(|t| {
                t.stands() && t.who == c.author && t.at > c.timestamp && Some(&t.activity) != except
            })
        })
        .collect()
}

fn my_waiting(plan: &ActionHash) -> ExternResult<Vec<Link>> {
    let me = agent_info()?.agent_initial_pubkey;
    let all = claims(plan)?;
    let ticks = ticks(&hand_outs()?)?;
    Ok(waiting(&all, &ticks, None)
        .into_iter()
        .filter(|l| l.author == me)
        .cloned()
        .collect())
}

/// Whether members approved `plan` as a distribution plan.
pub fn approved(plan: &ActionHash) -> ExternResult<bool> {
    let state = apply::state(&mut Standing::default(), &Roll::load()?)?;
    Ok(state
        .approved
        .iter()
        .any(|a| a.kind == PlanKind::Distribution && &a.hash == plan))
}

/// "I'd like one": join the list. Integrity checks the rule keeps one.
pub fn claim(plan: ActionHash) -> ExternResult<ActionHash> {
    if !approved(&plan)? {
        return Err(guest("The list opens once members approve the plan."));
    }
    if !my_waiting(&plan)?.is_empty() {
        return Err(guest("You're already on the list."));
    }
    let me = agent_info()?.agent_initial_pubkey;
    create_link(plan, me, LinkTypes::Claims, ())
}

/// Leave the list (the app asks first).
pub fn withdraw(plan: ActionHash) -> ExternResult<()> {
    for link in my_waiting(&plan)? {
        delete_link(link.create_link_hash, GetOptions::default())?;
    }
    Ok(())
}

/// The plan's rule, if it is a plan with a checked rule.
pub fn rule_of(plan: &ActionHash) -> ExternResult<Option<project_integrity::Distribution>> {
    let Some(p) = reads::proposal(plan)? else {
        return Ok(None);
    };
    let ProposalKind::Plan(found) = p.entry.kind else {
        return Ok(None);
    };
    Ok(found
        .distribution
        .filter(|d| sp_distribution::check_terms(&d.terms()).is_ok()))
}
