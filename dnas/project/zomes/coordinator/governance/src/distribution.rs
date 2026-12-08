//! Claiming a share of what a Distribution plan shares out, and the queue or draw every
//! member's app works out the same way (LAUNCH §6, ADR 0141).

use std::collections::BTreeSet;

use hdk::prelude::*;
use project_integrity::{Distribution, LinkTypes, ProposalKind};
use sp_distribution::{check_terms, outcome, seed_from, Claim, Outcome, Round};
use sp_governance::plans::PlanKind;

use crate::apply::{self, Standing};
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
    pub closes: Option<Timestamp>,
    pub draw: Option<Timestamp>,
    pub rotation: bool,
    /// Whether members approved the plan: claims count only then.
    pub approved: bool,
    /// Everyone whose claim counts, in the order they are served.
    pub order: Vec<AgentPubKey>,
    /// How many from the front of `order` get one.
    pub given: usize,
    /// False until a lottery is drawn.
    pub decided: bool,
    /// Who missed out on the project's previous distribution (they go first with rotation).
    pub missed: Vec<AgentPubKey>,
    /// Whether the caller has a claim in.
    pub claimed: bool,
}

/// Claim a share for yourself; integrity checks the plan's rule takes claims now.
pub fn claim(plan: ActionHash) -> ExternResult<ActionHash> {
    let me = agent_info()?.agent_initial_pubkey;
    if claims(&plan)?.iter().any(|l| l.author == me) {
        return Err(wasm_error!(WasmErrorInner::Guest(
            "You already asked for a share.".into()
        )));
    }
    create_link(plan, me, LinkTypes::Claims, ())
}

/// Withdraw your claim, while the rule still lets you.
pub fn withdraw(plan: ActionHash) -> ExternResult<()> {
    let me = agent_info()?.agent_initial_pubkey;
    for link in claims(&plan)?.into_iter().filter(|l| l.author == me) {
        delete_link(link.create_link_hash, GetOptions::default())?;
    }
    Ok(())
}

fn claims(plan: &ActionHash) -> ExternResult<Vec<Link>> {
    get_links(
        LinkQuery::try_new(plan.clone(), LinkTypes::Claims)?,
        GetStrategy::default(),
    )
}

fn rule_of(plan: &ActionHash) -> ExternResult<Option<(Distribution, Round, Timestamp)>> {
    let Some(p) = reads::proposal(plan)? else {
        return Ok(None);
    };
    let ProposalKind::Plan(found) = p.entry.kind else {
        return Ok(None);
    };
    let Some(d) = found.distribution else {
        return Ok(None);
    };
    let Ok(rule) = check_terms(&d.terms()) else {
        return Ok(None);
    };
    let round = Round {
        rule,
        quantity: d.quantity,
        closes: d.closes.map(|t| t.as_micros()),
        draw: d.draw.map(|t| t.as_micros()),
        rotation: d.rotation,
    };
    Ok(Some((d, round, p.at)))
}

/// The plan's outcome now, with who missed out last time first if it rotates.
fn worked_out(
    plan: &ActionHash,
    round: &Round,
    missed: &BTreeSet<AgentPubKey>,
) -> ExternResult<Outcome<AgentPubKey>> {
    let links = claims(plan)?;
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
                sp_distribution::claim_open(round.rule, round.closes, l.timestamp.as_micros())
            })
            .map(|l| l.create_link_hash.get_raw_39().to_vec())
            .collect(),
    );
    Ok(outcome(round, &list, missed, seed, sys_time()?.as_micros()))
}

/// Who missed out on the approved distribution proposed just before `before`, if any. Its own
/// rotation isn't replayed, so this looks back one round only.
fn missed_before(
    approved: &[ActionHash],
    before: Timestamp,
) -> ExternResult<BTreeSet<AgentPubKey>> {
    let mut latest: Option<(Timestamp, ActionHash, Round)> = None;
    for hash in approved {
        if let Some((_, round, at)) = rule_of(hash)? {
            if at < before && latest.as_ref().is_none_or(|(t, _, _)| at > *t) {
                latest = Some((at, hash.clone(), round));
            }
        }
    }
    let Some((_, hash, round)) = latest else {
        return Ok(BTreeSet::new());
    };
    let o = worked_out(&hash, &round, &BTreeSet::new())?;
    if !o.decided {
        return Ok(BTreeSet::new());
    }
    Ok(o.order.into_iter().skip(o.given).collect())
}

pub fn view(plan: ActionHash) -> ExternResult<Option<DistributionView>> {
    let Some((d, round, at)) = rule_of(&plan)? else {
        return Ok(None);
    };
    let state = apply::state(&mut Standing::default(), &Roll::load()?)?;
    let approved: Vec<ActionHash> = state
        .approved
        .iter()
        .filter(|a| a.kind == PlanKind::Distribution)
        .map(|a| a.hash.clone())
        .collect();
    let missed = if round.rotation {
        missed_before(&approved, at)?
    } else {
        BTreeSet::new()
    };
    let o = worked_out(&plan, &round, &missed)?;
    let me = agent_info()?.agent_initial_pubkey;
    Ok(Some(DistributionView {
        approved: approved.contains(&plan),
        claimed: claims(&plan)?.iter().any(|l| l.author == me),
        plan,
        rule: d.rule,
        item: d.item,
        quantity: d.quantity,
        closes: d.closes,
        draw: d.draw,
        rotation: d.rotation,
        order: o.order,
        given: o.given,
        decided: o.decided,
        missed: missed.into_iter().collect(),
    }))
}
