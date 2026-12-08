//! What a hand-out gives out (ADR 0141): the plan's rule over the interest list, worked out the
//! same way in every member's app. The view shows the hand-out under way, else the next one,
//! else the last.

use std::collections::BTreeSet;

use hdk::prelude::*;
use project_integrity::{Activity, Distribution};
use sp_distribution::{
    check_terms, fair_share, keeps_list, outcome, seed_from, Claim, Outcome, Round, Rule,
};

use crate::distribution as list;
use crate::give::{tick_views, Counts, TickView};
use crate::reads::Found;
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
    pub plan: ActionHash,
    pub rule: String,
    pub item: String,
    /// How many each hand-out has.
    pub quantity: Option<u32>,
    pub rotation: bool,
    /// Whether members approved the plan: the list opens then.
    pub approved: bool,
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
    /// How much of the hand-out's quantity nobody has taken yet.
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
    d: &Distribution,
    hand_out: &Found<Activity>,
    claims: &[Link],
    ticks: &[Tick],
    missed: &BTreeSet<AgentPubKey>,
    now: i64,
) -> Option<Outcome<AgentPubKey>> {
    let rule = check_terms(&d.terms()).ok()?;
    let round = Round {
        rule,
        start: hand_out.entry.starts_at.as_micros(),
        quantity: d.quantity,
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

/// Who missed out at the hand-out before `index` (one round back; its own rotation isn't
/// replayed).
fn missed_before(
    d: &Distribution,
    hand_outs: &[Found<Activity>],
    index: usize,
    claims: &[Link],
    ticks: &[Tick],
    now: i64,
) -> BTreeSet<AgentPubKey> {
    let Some(previous) = index.checked_sub(1).and_then(|i| hand_outs.get(i)) else {
        return BTreeSet::new();
    };
    let Some(o) = served(d, previous, claims, ticks, &BTreeSet::new(), now) else {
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
    d: &Distribution,
    hand_outs: &[Found<Activity>],
    i: usize,
    a: &Found<Activity>,
    claims: &[Link],
    ticks: &'a [Tick],
    now: i64,
) -> AtHandOut<'a> {
    let missed = if d.rotation {
        missed_before(d, hand_outs, i, claims, ticks, now)
    } else {
        BTreeSet::new()
    };
    let o = served(d, a, claims, ticks, &missed, now);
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

pub fn view(plan: ActionHash) -> ExternResult<Option<DistributionView>> {
    let Some(d) = list::rule_of(&plan)? else {
        return Ok(None);
    };
    let rule = check_terms(&d.terms()).ok();
    let me = agent_info()?.agent_initial_pubkey;
    let now = sys_time()?;
    let claims = list::claims(&plan)?;
    let hand_outs = list::hand_outs()?;
    let all = ticks::ticks(&hand_outs)?;
    let people = on_list_now(&claims, &all);
    let index = if rule.is_some_and(keeps_list) {
        shown(&hand_outs, now)
    } else {
        None
    };
    let current = index.and_then(|i| hand_outs.get(i).map(|a| (i, a)));
    let (o, missed, at) = match current {
        Some((i, a)) => at_hand_out(&d, &hand_outs, i, a, &claims, &all, now.as_micros()),
        None => (None, BTreeSet::new(), Vec::new()),
    };
    let o = o.unwrap_or(Outcome {
        order: people.clone(),
        given: 0,
        decided: false,
        walk_ups: 0,
    });
    let share = fair_share(rule == Some(Rule::EqualShares), d.quantity, o.given);
    let hands_out = match current {
        Some((_, a)) => ticks::my_role(&a.hash)?.is_some(),
        None => false,
    };
    let counts = Counts::new(d.quantity, share, &o, &at);
    Ok(Some(DistributionView {
        approved: list::approved(&plan)?,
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
        plan,
        rule: d.rule,
        item: d.item,
        quantity: d.quantity,
        rotation: d.rotation,
    }))
}
