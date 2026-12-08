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

pub use crate::handout::{view, DistributionView};

/// Someone ticked off at a hand-out.
pub struct Handed {
    pub activity: ActionHash,
    pub who: AgentPubKey,
    pub at: Timestamp,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct HandOverInput {
    pub activity: ActionHash,
    pub agent: AgentPubKey,
}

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

/// Everyone ticked off at these hand-outs.
pub fn handed(hand_outs: &[Found<Activity>]) -> ExternResult<Vec<Handed>> {
    let mut out = Vec::new();
    for a in hand_outs {
        let links = get_links(
            LinkQuery::try_new(a.hash.clone(), LinkTypes::HandedOver)?,
            GetStrategy::default(),
        )?;
        out.extend(links.into_iter().filter_map(|l| {
            Some(Handed {
                who: l.target.into_agent_pub_key()?,
                activity: a.hash.clone(),
                at: l.timestamp,
            })
        }));
    }
    Ok(out)
}

/// The claims still on the list: no one ticked their author off after them, except at
/// `except` (a hand-out's own ticks don't take people off its own queue).
pub fn waiting<'a>(
    claims: &'a [Link],
    handed: &[Handed],
    except: Option<&ActionHash>,
) -> Vec<&'a Link> {
    claims
        .iter()
        .filter(|c| c.target.clone().into_agent_pub_key().as_ref() == Some(&c.author))
        .filter(|c| {
            !handed
                .iter()
                .any(|h| h.who == c.author && h.at > c.timestamp && Some(&h.activity) != except)
        })
        .collect()
}

fn my_waiting(plan: &ActionHash) -> ExternResult<Vec<Link>> {
    let me = agent_info()?.agent_initial_pubkey;
    let all = claims(plan)?;
    let ticks = handed(&hand_outs()?)?;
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

/// Tick someone off at a hand-out: they received one and leave the list.
pub fn hand_over(input: HandOverInput) -> ExternResult<ActionHash> {
    let membership =
        crate::calls::my_membership()?.ok_or_else(|| guest("Only members hand things out."))?;
    let already = get_links(
        LinkQuery::try_new(input.activity.clone(), LinkTypes::HandedOver)?,
        GetStrategy::default(),
    )?
    .into_iter()
    .any(|l| l.target.into_agent_pub_key().as_ref() == Some(&input.agent));
    if already {
        return Err(guest("They're already ticked off at this hand-out."));
    }
    create_link(
        input.activity,
        input.agent,
        LinkTypes::HandedOver,
        LinkTag::new(membership.get_raw_39().to_vec()),
    )
}

/// Undo your own tick (a mistake): they go back on the list where they were.
pub fn undo_hand_over(input: HandOverInput) -> ExternResult<()> {
    let me = agent_info()?.agent_initial_pubkey;
    let links = get_links(
        LinkQuery::try_new(input.activity, LinkTypes::HandedOver)?,
        GetStrategy::default(),
    )?;
    for l in links {
        if l.author == me && l.target.into_agent_pub_key().as_ref() == Some(&input.agent) {
            delete_link(l.create_link_hash, GetOptions::default())?;
        }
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
