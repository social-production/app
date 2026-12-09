//! What a hand-out gives out of one batch (ADR 0141): the batch's method over its interest list,
//! worked out the same way in every member's app. The view shows the hand-out under way, else
//! the next one, else the last, among those since the batch came into stock.

use std::collections::BTreeSet;

use hdk::prelude::*;
use project_integrity::Activity;
use sp_distribution::{fair_share, keeps_list, outcome, seed_from, Claim, Outcome, Round, Rule};

use crate::carry::Pool;
use crate::distribution as list;
use crate::give::{tick_views, Counts, TickView};
use crate::reads::Found;
use crate::stock::{self, Shared};
use crate::ticks::{self, Tick};

#[derive(Serialize, Deserialize, Debug)]
pub struct HandOutView {
    pub activity: ActionHash,
    pub title: String,
    pub starts_at: Timestamp,
    pub ends_at: Timestamp,
}

impl HandOutView {
    fn of(a: &Found<Activity>) -> Self {
        HandOutView {
            activity: a.hash.clone(),
            title: a.entry.title.clone(),
            starts_at: a.entry.starts_at,
            ends_at: a.entry.ends_at,
        }
    }
}

/// A wire view: its flags are independent facts the UI reads, not a state machine.
#[allow(clippy::struct_excessive_bools)]
#[derive(Serialize, Deserialize, Debug)]
pub struct DistributionView {
    pub batch: ActionHash,
    pub rule: String,
    pub item: String,
    pub unit: String,
    /// How much the batch held.
    pub amount: u32,
    pub rotation: bool,
    /// How much nobody has taken yet, at any hand-out.
    pub in_stock: u32,
    pub each: u32,
    /// Lent and come back, rather than passed on (ADR 0144).
    pub durable: bool,
    /// The directory holding body with legal title, when one was picked.
    pub holder: Option<ActionHash>,
    /// A member marked it gone off: it has no hand-outs any more.
    pub gone_off: bool,
    /// How many people are on the list now.
    pub waiting: usize,
    /// Whether the caller is on the list now.
    pub on_list: bool,
    /// The hand-out shown: under way, else the next, else the last; none planned yet.
    pub hand_out: Option<HandOutView>,
    /// Everyone that hand-out serves, in order (the list itself when none is planned).
    pub order: Vec<AgentPubKey>,
    /// How many from the front of `order` get one.
    pub given: usize,
    /// False until a lottery is drawn (or the equal shares list is fixed) at the start.
    pub decided: bool,
    /// Who has been ticked off at that hand-out (ticks nobody disputed).
    pub received: Vec<AgentPubKey>,
    /// Every tick at that hand-out, disputed ones included.
    pub ticks: Vec<TickView>,
    /// Whether the caller took a role at that hand-out: they tick people off.
    pub hands_out: bool,
    /// How much one person gets by default (an equal share, else one).
    pub share: u32,
    /// How much of what the batch had at that hand-out's start nobody has taken yet.
    pub left: Option<u32>,
    /// What's left beyond the shares still owed to those who get one: up for grabs.
    pub spare: Option<u32>,
    /// How many at the back of `order` joined after the start (lottery, equal shares).
    pub walk_ups: usize,
    /// Who missed out at the hand-out before (a rotating lottery draws them first).
    pub missed: Vec<AgentPubKey>,
}

/// The rule over the list, for one hand-out.
fn served(
    d: &Shared,
    hand_out: &Found<Activity>,
    claims: &[Link],
    ticks: &[Tick],
    missed: &BTreeSet<AgentPubKey>,
    now: i64,
) -> Option<Outcome<AgentPubKey>> {
    let round = Round {
        rule: d.rule,
        start: hand_out.entry.starts_at.as_micros(),
        // Equal shares split what's left; otherwise each person gets the batch's `each`.
        quantity: Some(if d.rule == Rule::EqualShares {
            left_at(d, hand_out, ticks)
        } else {
            left_at(d, hand_out, ticks) / d.batch.each.max(1)
        }),
        rotation: d.rotation,
    };
    let ends = hand_out.entry.ends_at;
    let on: Vec<&Link> = list::waiting(claims, ticks, Some(&hand_out.hash))
        .into_iter()
        .filter(|c| c.timestamp <= ends)
        .collect();
    let mut entries: Vec<Vec<u8>> = on
        .iter()
        .filter(|c| c.timestamp.as_micros() <= round.start)
        .map(|c| c.create_link_hash.get_raw_39().to_vec())
        .collect();
    entries.push(hand_out.hash.get_raw_39().to_vec());
    let people: Vec<Claim<AgentPubKey>> = on
        .iter()
        .map(|c| Claim {
            who: c.author.clone(),
            at: c.timestamp.as_micros(),
        })
        .collect();
    Some(outcome(&round, &people, missed, seed_from(entries), now))
}

/// What the batch had left when `hand_out` started: its amount less standing ticks at earlier
/// hand-outs.
fn left_at(d: &Shared, hand_out: &Found<Activity>, ticks: &[Tick]) -> u32 {
    let taken: u32 = ticks
        .iter()
        .filter(|t| t.holds() && t.activity != hand_out.hash && t.at < hand_out.entry.starts_at)
        .map(|t| t.amount)
        .sum();
    d.batch.amount.saturating_sub(taken)
}

/// Who missed out at the hand-out before `index` (one round back; its own rotation isn't
/// replayed).
fn missed_before(
    d: &Shared,
    hand_outs: &[Found<Activity>],
    index: usize,
    pool: &Pool,
    ticks: &[Tick],
    now: i64,
) -> BTreeSet<AgentPubKey> {
    let Some(previous) = index.checked_sub(1).and_then(|i| hand_outs.get(i)) else {
        return BTreeSet::new();
    };
    let claims = pool.at(previous.entry.starts_at);
    let Some(o) = served(d, previous, &claims, ticks, &BTreeSet::new(), now) else {
        return BTreeSet::new();
    };
    let got: BTreeSet<&AgentPubKey> = ticks
        .iter()
        .filter(|t| t.stands() && t.activity == previous.hash)
        .map(|t| &t.who)
        .collect();
    o.order
        .into_iter()
        .skip(o.given)
        .filter(|a| !got.contains(a))
        .collect()
}

type AtHandOut<'a> = (
    Option<Outcome<AgentPubKey>>,
    BTreeSet<AgentPubKey>,
    Vec<&'a Tick>,
);

/// One hand-out's outcome, who missed out at the one before, and its ticks.
fn at_hand_out<'a>(
    d: &Shared,
    hand_outs: &[Found<Activity>],
    i: usize,
    a: &Found<Activity>,
    pool: &Pool,
    ticks: &'a [Tick],
    now: i64,
) -> AtHandOut<'a> {
    let missed = if d.rotation {
        missed_before(d, hand_outs, i, pool, ticks, now)
    } else {
        BTreeSet::new()
    };
    let o = served(d, a, &pool.at(a.entry.starts_at), ticks, &missed, now);
    let at = ticks.iter().filter(|t| t.activity == a.hash).collect();
    (o, missed, at)
}

/// Under way, else the next, else the last.
fn shown(hand_outs: &[Found<Activity>], now: Timestamp) -> Option<usize> {
    let under_way = hand_outs
        .iter()
        .rposition(|a| a.entry.starts_at <= now && now <= a.entry.ends_at);
    under_way
        .or_else(|| hand_outs.iter().position(|a| a.entry.starts_at > now))
        .or_else(|| hand_outs.len().checked_sub(1))
}

/// Everyone on the list now, in the order they joined.
fn on_list_now(claims: &[Link], ticks: &[Tick]) -> Vec<AgentPubKey> {
    let mut on_now: Vec<&Link> = list::waiting(claims, ticks, None);
    on_now.sort_by_key(|c| (c.timestamp, c.author.clone()));
    let mut people: Vec<AgentPubKey> = Vec::new();
    for c in on_now {
        if !people.contains(&c.author) {
            people.push(c.author.clone());
        }
    }
    people
}

/// The hand-outs that serve a batch in stock since `at`.
fn since(at: Timestamp) -> ExternResult<Vec<Found<Activity>>> {
    Ok(list::hand_outs()?
        .into_iter()
        .filter(|a| a.entry.ends_at >= at)
        .collect())
}

/// Equal shares split what's left among those served; otherwise each gets the batch's `each`.
fn share_of(d: &Shared, quantity: Option<u32>, given: usize) -> u32 {
    if d.rule == Rule::EqualShares {
        fair_share(true, quantity, given)
    } else {
        d.batch.each.max(1)
    }
}

pub fn view(batch: ActionHash) -> ExternResult<Option<DistributionView>> {
    let Some(d) = stock::shared(&batch)? else {
        return Ok(None);
    };
    let me = agent_info()?.agent_initial_pubkey;
    let now = sys_time()?;
    let hand_outs = since(d.since)?;
    let (pool, all) = Pool::load(&batch, &d)?;
    let people = on_list_now(&pool.at(now), &all);
    let index = (keeps_list(d.rule) && !d.gone_off).then(|| shown(&hand_outs, now));
    let current = index
        .flatten()
        .and_then(|i| hand_outs.get(i).map(|a| (i, a)));
    let (o, missed, at) = match current {
        Some((i, a)) => at_hand_out(&d, &hand_outs, i, a, &pool, &all, now.as_micros()),
        None => (None, BTreeSet::new(), Vec::new()),
    };
    let o = o.unwrap_or(Outcome {
        order: people.clone(),
        given: 0,
        decided: false,
        walk_ups: 0,
    });
    let quantity = current.map(|(_, a)| left_at(&d, a, &all));
    let share = share_of(&d, quantity, o.given);
    let hands_out = current.map_or(Ok(false), |(_, a)| {
        ticks::my_role(&a.hash).map(|r| r.is_some())
    })?;
    let counts = Counts::new(quantity, share, &o, &at);
    let taken: u32 = all.iter().filter(|t| t.holds()).map(|t| t.amount).sum();
    Ok(Some(DistributionView {
        waiting: people.len(),
        on_list: people.contains(&me),
        hand_out: current.map(|(_, a)| HandOutView::of(a)),
        received: at
            .iter()
            .filter(|t| t.stands())
            .map(|t| t.who.clone())
            .collect(),
        ticks: tick_views(&at, &me, hands_out),
        hands_out,
        share,
        left: counts.left,
        spare: counts.spare,
        walk_ups: o.walk_ups,
        order: o.order,
        given: o.given,
        decided: o.decided,
        missed: missed.into_iter().collect(),
        batch,
        rule: d.rule.id().to_string(),
        in_stock: d.batch.amount.saturating_sub(taken),
        gone_off: d.gone_off,
        item: d.batch.item,
        unit: d.batch.unit,
        amount: d.batch.amount,
        each: d.batch.each,
        durable: d.batch.durable,
        holder: d.batch.holder,
        rotation: d.rotation,
    }))
}
