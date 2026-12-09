//! What a project has produced to share (ADR 0141, owner 9 Dec): batches members confirmed, or
//! deliveries a member here said arrived, each with the method it is shared by. A batch past its
//! use-by date is flagged until a member checks it; one marked gone off leaves the stock.

use hdk::prelude::*;
use project_integrity::{Batch, Distribution, EntryTypes, LinkTypes, Proposal, ProposalKind};
use sp_distribution::Rule;
use sp_governance::plans::PlanKind;
use sp_governance::Verdict;

use crate::apply::{self, Standing};
use crate::reads;
use crate::roll::Roll;
use crate::ticks::guest;
use crate::views::tally_view;

/// A batch in stock: how it is shared and since when.
pub struct Shared {
    pub batch: Batch,
    pub rule: Rule,
    /// When members confirmed it, or when it arrived here.
    pub since: Timestamp,
    /// A member marked it gone off after its use-by date.
    pub gone_off: bool,
    /// A lottery draws whoever missed out last time first (the plan's setting).
    pub rotation: bool,
}

fn links(base: &ActionHash, kind: LinkTypes) -> ExternResult<Vec<Link>> {
    get_links(
        LinkQuery::try_new(base.clone(), kind)?,
        GetStrategy::default(),
    )
}

fn latest(mut all: Vec<Link>) -> Option<Link> {
    all.retain(|l| l.target.clone().into_agent_pub_key().as_ref() == Some(&l.author));
    all.into_iter()
        .max_by_key(|l| (l.timestamp, l.create_link_hash.clone()))
}

/// The latest use-by check: (gone off, who, when).
pub fn use_by_check(batch: &ActionHash) -> ExternResult<Option<(bool, AgentPubKey, Timestamp)>> {
    Ok(latest(links(batch, LinkTypes::UseBy)?)
        .map(|l| (l.tag.0.first() == Some(&0), l.author, l.timestamp)))
}

/// A delivery's arrival here: the method it is shared by, who said it arrived, and when.
pub fn arrival(batch: &ActionHash) -> ExternResult<Option<(Rule, AgentPubKey, Timestamp)>> {
    let mut all = links(batch, LinkTypes::Arrived)?;
    all.sort_by_key(|l| (l.timestamp, l.create_link_hash.clone()));
    Ok(all.into_iter().find_map(|l| {
        let rule = std::str::from_utf8(&l.tag.0).ok().and_then(Rule::parse)?;
        Some((rule, l.author, l.timestamp))
    }))
}

/// The newest approved distribution plan's settings.
pub fn plan_terms() -> ExternResult<Option<Distribution>> {
    let state = apply::state(&mut Standing::default(), &Roll::load()?)?;
    let mut newest = None;
    for a in state.approved.iter().rev() {
        if a.kind != PlanKind::Distribution {
            continue;
        }
        if let Some(p) = reads::proposal(&a.hash)? {
            if let ProposalKind::Plan(plan) = p.entry.kind {
                newest = plan.distribution;
                break;
            }
        }
    }
    Ok(newest)
}

/// The batch at `hash` and its proposal, if it is one.
pub fn batch_of(hash: &ActionHash) -> ExternResult<Option<(reads::Found<Proposal>, Batch)>> {
    let Some(p) = reads::proposal(hash)? else {
        return Ok(None);
    };
    Ok(match p.entry.kind.clone() {
        ProposalKind::Batch(b) => Some((p, b)),
        _ => None,
    })
}

/// The batch at `hash`, if it is in stock (confirmed, or a delivery that arrived).
pub fn shared(hash: &ActionHash) -> ExternResult<Option<Shared>> {
    let Some((p, batch)) = batch_of(hash)? else {
        return Ok(None);
    };
    let (rule, since) = if batch.from.is_some() {
        match arrival(hash)? {
            Some((rule, _, at)) => (rule, at),
            None => return Ok(None),
        }
    } else {
        let me = agent_info()?.agent_initial_pubkey;
        let t = tally_view(&p, &me, &Roll::load()?)?;
        match (t.status, t.closed_at, batch.rule()) {
            (Verdict::Passed, Some(at), Some(rule)) => (rule, at),
            _ => return Ok(None),
        }
    };
    let gone_off = use_by_check(hash)?.is_some_and(|(gone, _, _)| gone);
    let rotation = plan_terms()?.is_some_and(|d| d.rotation);
    Ok(Some(Shared {
        batch,
        rule,
        since,
        gone_off,
        rotation,
    }))
}

/// File a batch: a member's, checked against the plan's methods, or a delivery's mirror from
/// the sending project (filed once; filing it again returns the first).
pub fn file(batch: Batch) -> ExternResult<Option<ActionHash>> {
    let Some(from) = &batch.from else {
        let methods = plan_terms()?.map(|d| d.methods).unwrap_or_default();
        if !methods.contains(&batch.method) {
            return Err(guest("Pick one of the ways the distribution plan allows."));
        }
        return Ok(None);
    };
    for p in reads::proposals()? {
        if let ProposalKind::Batch(b) = &p.entry.kind {
            if b.from.as_ref().is_some_and(|f| f.batch == from.batch) {
                return Ok(Some(p.hash));
            }
        }
    }
    let membership = crate::calls::my_membership()?;
    let members = crate::voters::snapshot(
        &Roll::load()?,
        membership.as_ref(),
        sys_time()?,
        &mut Standing::default(),
        true,
    )?;
    let hash = create_entry(EntryTypes::Proposal(Proposal {
        space: space_scope::current()?,
        kind: ProposalKind::Batch(batch),
        membership,
        members,
        organizer: None,
    }))?;
    create_link(space_scope::base()?, hash.clone(), LinkTypes::Proposals, ())?;
    Ok(Some(hash))
}

/// A member checks a batch past its use-by date.
pub fn check_use_by(batch: ActionHash, gone_off: bool) -> ExternResult<ActionHash> {
    crate::calls::my_membership()?.ok_or_else(|| guest("Members check what's in stock."))?;
    let me = agent_info()?.agent_initial_pubkey;
    create_link(
        batch,
        me,
        LinkTypes::UseBy,
        LinkTag::new(vec![u8::from(!gone_off)]),
    )
}

/// A member here says a delivery arrived, and picks how it is shared.
pub fn arrived(batch: ActionHash, method: String) -> ExternResult<ActionHash> {
    crate::calls::my_membership()?.ok_or_else(|| guest("Members say what arrived."))?;
    let methods = plan_terms()?.map(|d| d.methods).unwrap_or_default();
    if !methods.contains(&method) || method == Rule::Deliver.id() {
        return Err(guest("Pick one of the ways this project's plan allows."));
    }
    if arrival(&batch)?.is_some() {
        return Err(guest("Someone already said it arrived."));
    }
    let me = agent_info()?.agent_initial_pubkey;
    create_link(
        batch,
        me,
        LinkTypes::Arrived,
        LinkTag::new(method.into_bytes()),
    )
}

/// Whether a delivery from the sending project's `source` batch arrived here, and when.
pub fn arrived_from(source: &ActionHash) -> ExternResult<Option<Timestamp>> {
    for p in reads::proposals()? {
        if let ProposalKind::Batch(b) = &p.entry.kind {
            if b.from.as_ref().is_some_and(|f| &f.batch == source) {
                if let Some((_, _, at)) = arrival(&p.hash)? {
                    return Ok(Some(at));
                }
            }
        }
    }
    Ok(None)
}
