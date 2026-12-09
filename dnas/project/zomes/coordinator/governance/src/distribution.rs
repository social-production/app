//! A batch's standing interest list and the hand-outs that serve it (LAUNCH §6, ADR 0141, owner
//! 9 Dec). People say "I'd like one" on a batch in stock and stay on its list until someone
//! ticks them off at a hand-out (an activity on a stage of the distribution plan). Each hand-out
//! serves every batch in stock by its method, and every member's app works out the same queue
//! or draw (`handout`).

use hdk::prelude::*;
use project_integrity::{Activity, LinkTypes, UnitEntryTypes, HAND_OUT_STAGE};
use sp_distribution::keeps_list;

use crate::carry::Family;
use crate::reads::{self, Found};
use crate::stock::{self, Shared};
use crate::ticks::{guest, ticks, Tick};

pub use crate::handout::{view, DistributionView};

/// Every `Claims` link on the batch: the list's raw material.
pub fn claims(batch: &ActionHash) -> ExternResult<Vec<Link>> {
    get_links(
        LinkQuery::try_new(batch.clone(), LinkTypes::Claims)?,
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
/// at `except` (a hand-out's own ticks don't take people off its own queue). `ticks` are this
/// batch's.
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

/// This batch's ticks at any hand-out.
pub fn batch_ticks(batch: &ActionHash, hand_outs: &[Found<Activity>]) -> ExternResult<Vec<Tick>> {
    Ok(ticks(hand_outs)?
        .into_iter()
        .filter(|t| &t.batch == batch)
        .collect())
}

fn my_waiting(batch: &ActionHash) -> ExternResult<Vec<Link>> {
    let me = agent_info()?.agent_initial_pubkey;
    let all = claims(batch)?;
    let ticks = batch_ticks(batch, &hand_outs()?)?;
    Ok(waiting(&all, &ticks, None)
        .into_iter()
        .filter(|l| l.author == me)
        .cloned()
        .collect())
}

/// "I'd like one": join a batch's list once it is in stock.
pub fn claim(batch: ActionHash) -> ExternResult<ActionHash> {
    let shared: Option<Shared> = stock::shared(&batch)?;
    let Some(shared) = shared.filter(|s| !s.gone_off) else {
        return Err(guest("Its list opens once members confirm it."));
    };
    if !keeps_list(shared.rule) {
        return Err(guest("This one has no list: take what you need."));
    }
    if !my_waiting(&batch)?.is_empty() {
        return Err(guest("You're already on the list."));
    }
    let me = agent_info()?.agent_initial_pubkey;
    create_link(batch, me, LinkTypes::Claims, ())
}

/// Leave a batch's list (the app asks first), and any earlier batch of the same thing whose
/// list carried you onto it (`carry`).
pub fn withdraw(batch: ActionHash) -> ExternResult<()> {
    let mut lists = vec![batch.clone()];
    if let Some(d) = stock::shared(&batch)? {
        let family = Family::load(&batch, &d, &ticks(&hand_outs()?)?)?;
        lists = family.hashes().cloned().collect();
        let mine = lists.iter().position(|h| h == &batch).map_or(0, |i| i + 1);
        lists.truncate(mine);
    }
    for list in lists {
        for link in my_waiting(&list)? {
            delete_link(link.create_link_hash, GetOptions::default())?;
        }
    }
    Ok(())
}
