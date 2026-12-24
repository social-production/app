//! One moderator removing child abuse material, and moderators putting it back (ADR 0184). The
//! removal is this network's record because the board is here; the project network holds the item,
//! the report and a pointer to the removal. Every reader judges the same records
//! (`sp_takedown::judge`) with the board replayed to each moment, so a removal by someone who
//! didn't moderate then does nothing, and one made while its author did still stands after they
//! leave. A removal without its report in the project network doesn't count either.

mod api;
mod copies;
mod urgent;

use std::collections::{BTreeMap, BTreeSet};

use acting::{create_entry, create_link};
use hdk::prelude::*;
use identity_integrity::{EntryTypes, LinkTypes, Seat, Takedown, BOARD_YES, TAKEDOWN_PATH};
use sp_takedown::{judge, Removal, Verdict, Vote, KEEP_REMOVED, PUT_BACK, SEAT_VOTES_MAX};

use crate::board::Ledger;
use crate::guest_error;
use crate::records::{action_targets, decode, links, live};

#[derive(Serialize, Deserialize, Debug)]
pub struct TakeDownInput {
    pub space: ActionHash,
    pub item: ActionHash,
    pub kind: String,
    pub report: ActionHash,
    /// The space's seed, when the whole space is removed: its listing goes too.
    pub seed: Option<String>,
}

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

#[derive(Serialize, Deserialize, Debug)]
pub struct PutBackInput {
    pub takedown: ActionHash,
    pub yes: bool,
}

/// Votes someone else counts by the moderators' majority (a report's "It isn't child abuse").
#[derive(Serialize, Deserialize, Debug)]
pub struct Said {
    pub by: AgentPubKey,
    pub at: Timestamp,
    pub yes: bool,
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
        let latest: BTreeMap<AgentPubKey, bool> = votes.into_iter().map(|v| (v.by, v.yes)).collect();
        let yes = latest.iter().filter(|(a, y)| **y && may.contains(a)).count();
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

/// Why the caller's seat lets them remove something: what validators check.
fn seat(me: &AgentPubKey) -> ExternResult<Option<Seat>> {
    if identity_integrity::founder_agents()?.contains(me) {
        return Ok(Some(Seat::Founder));
    }
    if let Some(seat) = crate::seats::own_seat()? {
        return Ok(Some(Seat::Founding(seat)));
    }
    let now = sys_time()?;
    let mut votes = links(me.clone(), LinkTypes::BoardVotes)?;
    votes.retain(|v| v.timestamp < now);
    votes.sort_by_key(|v| v.timestamp);
    let mut latest: BTreeMap<AgentPubKey, (bool, ActionHash)> = BTreeMap::new();
    for v in votes {
        let yes = v.tag.0.first() == Some(&BOARD_YES);
        latest.insert(v.author, (yes, v.create_link_hash));
    }
    let yes: Vec<ActionHash> = latest
        .into_values()
        .filter_map(|(yes, hash)| yes.then_some(hash))
        .take(SEAT_VOTES_MAX)
        .collect();
    Ok(sp_takedown::check_seat_votes(&yes).is_ok().then_some(Seat::Voted(yes)))
}

/// Remove a reported item, alone. The project network's `discussion.remove_item` calls this
/// once it has checked the report, then points readers of the space at the removal.
pub fn take_down(input: TakeDownInput) -> ExternResult<ActionHash> {
    let me = acting::me()?;
    let now = sys_time()?.as_micros();
    let may = Ledger::load(now)?.removers(now).contains(&me);
    let seat = if may { seat(&me)? } else { None };
    let Some(seat) = seat else {
        return Err(guest_error(
            "Only founders and moderators people have voted for can remove this.",
        ));
    };
    if let Some(done) = of(vec![input.item.clone()])?.iter().find(|t| t.put_back.is_none()) {
        return Ok(done.id.clone());
    }
    let listing = match input.seed {
        Some(seed) => crate::listings::by_seed(seed)?.map(|l| l.id),
        None => None,
    };
    submit(Takedown {
        listing,
        space: input.space,
        item: input.item,
        kind: input.kind,
        report: input.report,
        seat,
        pass: None,
    })
}

/// Write a removal and list it, for everyone and on its item. `take_down` checks first; tests
/// call this to prove what validators and readers refuse on their own.
pub fn submit(t: Takedown) -> ExternResult<ActionHash> {
    let bases = [Some(t.item.clone()), t.listing.clone()];
    let hash = create_entry(EntryTypes::Takedown(t))?;
    create_link(path()?, hash.clone(), LinkTypes::Takedowns, ())?;
    for base in bases.into_iter().flatten() {
        create_link(base, hash.clone(), LinkTypes::Takedowns, ())?;
    }
    Ok(hash)
}

/// Vote to put an item back, or to keep it removed after all.
pub fn vote(input: PutBackInput) -> ExternResult<Vec<TakedownView>> {
    let me = acting::me()?;
    let Some((removal, _)) = read(input.takedown.clone())? else {
        return Err(guest_error("That removal isn't here yet. Try again in a moment."));
    };
    let now = sys_time()?.as_micros();
    if !Ledger::load(now)?.removers(now).contains(&me) {
        return Err(guest_error(
            "Only founders and moderators people have voted for decide this.",
        ));
    }
    let tag = if input.yes { PUT_BACK } else { KEEP_REMOVED };
    create_link(input.takedown, me, LinkTypes::PutBacks, LinkTag(vec![tag]))?;
    of(vec![removal.item])
}

/// Whether more than half of the moderators agreed (`yes`) at some moment since `since`.
pub fn agreed(since: Timestamp, said: Vec<Said>) -> ExternResult<bool> {
    if !said.iter().any(|s| s.yes) {
        return Ok(false);
    }
    let ledger = Ledger::load(sys_time()?.as_micros())?;
    let votes: Vec<Vote<AgentPubKey>> = said
        .into_iter()
        .map(|s| Vote {
            by: s.by,
            at: s.at.as_micros(),
            yes: s.yes,
        })
        .collect();
    Ok(sp_takedown::settled(since.as_micros(), &votes, |at| ledger.removers(at)).is_some())
}
