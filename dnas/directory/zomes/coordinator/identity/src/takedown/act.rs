//! What moderators write: a removal, and votes to put one back (ADR 0184).

use std::collections::BTreeMap;

use acting::{create_entry, create_link};
use hdk::prelude::*;
use identity_integrity::{EntryTypes, LinkTypes, Seat, Takedown, BOARD_YES};
use sp_takedown::{Vote, KEEP_REMOVED, PUT_BACK, SEAT_VOTES_MAX};

use super::{of, path, read, TakedownView};
use crate::board::Ledger;
use crate::guest_error;
use crate::records::links;

#[derive(Serialize, Deserialize, Debug)]
pub struct TakeDownInput {
    pub space: ActionHash,
    pub item: ActionHash,
    pub kind: String,
    pub report: ActionHash,
    /// The space's seed, when the whole space is removed: its listing goes too.
    pub seed: Option<String>,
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
    Ok(sp_takedown::check_seat_votes(&yes)
        .is_ok()
        .then_some(Seat::Voted(yes)))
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
    // Readers would ignore these (`sp_takedown::judge`), so say why instead of doing nothing.
    let earlier = of(vec![input.item.clone()])?;
    if let Some(done) = earlier.iter().find(|t| t.put_back.is_none()) {
        return Ok(done.id.clone());
    }
    if earlier.iter().any(|t| t.report == input.report) {
        return Err(guest_error("Moderators already answered this report."));
    }
    if earlier.iter().any(|t| t.by == me) {
        return Err(guest_error(
            "You removed this before and it was put back, so another moderator decides now.",
        ));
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
        return Err(guest_error(
            "That removal isn't here yet. Try again in a moment.",
        ));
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
