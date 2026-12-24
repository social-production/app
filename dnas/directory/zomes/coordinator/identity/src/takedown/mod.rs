//! One moderator removing child abuse material, and moderators putting it back (ADR 0184). The
//! removal is this network's record because the board is here; the project network holds the item,
//! the report and a pointer to the removal. Every reader judges the same records
//! (`sp_takedown::judge`) with the board replayed to each moment, so a removal by someone who
//! didn't moderate then does nothing, and one made while its author did still stands after they
//! leave. A removal without its report in the project network doesn't count either.

mod act;
mod api;
mod copies;
mod urgent;

use std::collections::{BTreeMap, BTreeSet};

use hdk::prelude::*;
use identity_integrity::{LinkTypes, Takedown, TAKEDOWN_PATH};
use sp_takedown::{judge, Removal, Verdict, Vote, PUT_BACK};

use crate::board::Ledger;
use crate::records::{action_targets, decode, links, live};

/// One removal as anyone may see it. It names the item by its hash and never shows it.
#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct TakedownView {
    pub id: ActionHash,
    pub by: AgentPubKey,
    pub at: Timestamp,
    pub space: ActionHash,
    pub item: ActionHash,
    pub listing: Option<ActionHash>,
    pub kind: String,
    pub report: ActionHash,
    /// When moderators put it back, how many agreed and out of how many; `None` while it stands.
    pub put_back: Option<PutBackView>,
    /// Moderators for putting it back now, out of how many who may decide.
    pub yes: u32,
    pub of: u32,
    /// The caller's latest vote.
    pub mine: Option<bool>,
    /// Whether the caller may vote on it.
    pub may_vote: bool,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct PutBackView {
    pub at: Timestamp,
    pub yes: u32,
    pub of: u32,
}

type Found = (Removal<AgentPubKey, ActionHash>, Takedown);

fn path() -> ExternResult<EntryHash> {
    Path::from(TAKEDOWN_PATH).path_entry_hash()
}

fn read(id: ActionHash) -> ExternResult<Option<Found>> {
    let Some(record) = live(id.clone())? else {
        return Ok(None);
    };
    let Some(t) = decode::<Takedown>(&record)? else {
        return Ok(None);
    };
    let votes = links(id.clone(), LinkTypes::PutBacks)?
        .into_iter()
        .map(|l| Vote {
            yes: l.tag.0.first() == Some(&PUT_BACK),
            at: l.timestamp.as_micros(),
            by: l.author,
        })
        .collect();
    let removal = Removal {
        id,
        by: migrate_origin::author(&record),
        at: migrate_origin::time(&record).as_micros(),
        item: t.item.clone(),
        report: t.report.clone(),
        votes,
    };
    Ok(Some((removal, t)))
}

#[derive(Serialize, Debug)]
struct Claim {
    item: ActionHash,
    report: ActionHash,
}

/// Whether each removal answers a "Child abuse" report about its item, which only the project
/// network can say. One that can't be checked now doesn't count now.
fn answered(found: &[Found]) -> ExternResult<Vec<bool>> {
    let claims: Vec<Claim> = found
        .iter()
        .map(|(r, _)| Claim {
            item: r.item.clone(),
            report: r.report.clone(),
        })
        .collect();
    let answer = call(
        CallTargetCell::OtherRole("project".into()),
        ZomeName::from("discussion"),
        "answers".into(),
        None,
        claims,
    );
    match answer {
        Ok(ZomeCallResponse::Ok(io)) => io.decode().map_err(|e| wasm_error!(e)),
        _ => Ok(vec![false; found.len()]),
    }
}

/// The counted removals among `listed`, each with where it stands.
fn views(listed: Vec<Link>) -> ExternResult<Vec<TakedownView>> {
    let mut found: Vec<Found> = Vec::new();
    for id in action_targets(listed) {
        if !found.iter().any(|(r, _)| r.id == id) {
            found.extend(read(id)?);
        }
    }
    // Most reads find nothing, and then nobody needs the board.
    if found.is_empty() {
        return Ok(Vec::new());
    }
    let real = answered(&found)?;
    let found: Vec<Found> = found
        .into_iter()
        .zip(real)
        .filter_map(|(f, real)| real.then_some(f))
        .collect();
    let me = acting::me()?;
    let now = sys_time()?.as_micros();
    let ledger = Ledger::load(now)?;
    let (removals, entries): (Vec<_>, Vec<_>) = found.into_iter().unzip();
    let verdicts = judge(&removals, |at| ledger.removers(at));
    let may = ledger.removers(now);
    let count = |n: usize| u32::try_from(n).unwrap_or(u32::MAX);
    let mut out = Vec::new();
    for ((r, t), verdict) in removals.into_iter().zip(entries).zip(verdicts) {
        let put_back = match verdict {
            Verdict::Ignored => continue,
            Verdict::Stands => None,
            Verdict::PutBack { at, yes, of } => Some(PutBackView {
                at: Timestamp::from_micros(at),
                yes,
                of,
            }),
        };
        let mut votes = r.votes;
        votes.sort_by_key(|v| v.at);
        let latest: BTreeMap<AgentPubKey, bool> =
            votes.into_iter().map(|v| (v.by, v.yes)).collect();
        let yes = latest
            .iter()
            .filter(|(a, y)| **y && may.contains(a))
            .count();
        out.push(TakedownView {
            id: r.id,
            by: r.by,
            at: Timestamp::from_micros(r.at),
            space: t.space,
            item: t.item,
            listing: t.listing,
            kind: t.kind,
            report: t.report,
            may_vote: put_back.is_none() && may.contains(&me),
            put_back,
            yes: count(yes),
            of: count(may.len()),
            mine: latest.get(&me).copied(),
        });
    }
    out.sort_by_key(|v| std::cmp::Reverse(v.at));
    Ok(out)
}

/// Which of `items` (spaces' listings, spaces or messages) are removed now.
pub fn gone(items: Vec<ActionHash>) -> ExternResult<Vec<TakedownView>> {
    let mut found = of(items)?;
    found.retain(|t| t.put_back.is_none());
    Ok(found)
}

/// The listings whose whole space is removed now, for lists that leave them out.
pub fn gone_listings() -> ExternResult<BTreeSet<ActionHash>> {
    Ok(all()?
        .into_iter()
        .filter(|t| t.put_back.is_none())
        .filter_map(|t| t.listing)
        .collect())
}

/// Every counted removal, newest first.
pub fn all() -> ExternResult<Vec<TakedownView>> {
    views(links(path()?, LinkTypes::Takedowns)?)
}

/// The counted removals of each of `items`, newest first.
pub fn of(items: Vec<ActionHash>) -> ExternResult<Vec<TakedownView>> {
    let queries = items
        .into_iter()
        .map(|item| LinkQuery::try_new(item, LinkTypes::Takedowns))
        .collect::<ExternResult<Vec<_>>>()?;
    let listed = migrate_origin::get_links_many(queries, GetStrategy::default())?;
    views(listed.into_iter().flatten().collect())
}
