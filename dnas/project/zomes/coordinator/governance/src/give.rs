//! Giving out at a hand-out (ADR 0141, owner 9 Dec): what's left, what's up for grabs, and the
//! checks before a tick. Whoever gets one has their share kept for them; what's left beyond that
//! goes to the next in line and to walk-ups.

use hdk::prelude::*;
use sp_distribution::Outcome;

use crate::handout::view;
use crate::ticks::{guest, write_tick, Tick, TickInput};

/// One tick as the caller sees it.
#[allow(clippy::struct_excessive_bools)]
#[derive(Serialize, Deserialize, Debug)]
pub struct TickView {
    pub tick: ActionHash,
    pub who: AgentPubKey,
    pub by: AgentPubKey,
    pub amount: u32,
    pub disputed: bool,
    /// The caller made it, so they can undo it.
    pub mine: bool,
    /// The caller may dispute it (the receiver of a role holder's tick, or a role holder for a
    /// receiver's own).
    pub can_dispute: bool,
    /// The caller disputed it, so they can withdraw that.
    pub my_dispute: bool,
    /// A durable thing that came back.
    pub returned: bool,
}

pub fn tick_views(at: &[&Tick], me: &AgentPubKey, hands_out: bool) -> Vec<TickView> {
    at.iter()
        .map(|t| {
            let my_dispute = t.disputed_by.contains(me);
            let can_dispute = !my_dispute
                && ((&t.who == me && !t.by_self()) || (t.by_self() && hands_out && &t.who != me));
            TickView {
                tick: t.link.clone(),
                who: t.who.clone(),
                by: t.by.clone(),
                amount: t.amount,
                disputed: !t.stands(),
                mine: &t.by == me,
                can_dispute,
                my_dispute,
                returned: t.returned,
            }
        })
        .collect()
}

pub struct Counts {
    pub left: Option<u32>,
    pub spare: Option<u32>,
}

impl Counts {
    /// `left` is the quantity less what standing ticks took; `spare` also keeps a share for
    /// each of the first `given` still waiting.
    pub fn new(quantity: Option<u32>, share: u32, o: &Outcome<AgentPubKey>, at: &[&Tick]) -> Self {
        let standing: Vec<&&Tick> = at.iter().filter(|t| t.stands()).collect();
        let taken: u32 = standing
            .iter()
            .filter(|t| !t.returned)
            .map(|t| t.amount)
            .sum();
        let owed = o
            .order
            .iter()
            .take(o.given)
            .filter(|a| !standing.iter().any(|t| &t.who == *a))
            .count();
        let owed = share.saturating_mul(u32::try_from(owed).unwrap_or(u32::MAX));
        let left = quantity.map(|q| q.saturating_sub(taken));
        Counts {
            left,
            spare: left.map(|l| l.saturating_sub(owed)),
        }
    }
}

#[derive(Serialize, Deserialize, Debug)]
pub struct GiveInput {
    pub batch: ActionHash,
    pub activity: ActionHash,
    pub agent: AgentPubKey,
    pub amount: Option<u32>,
}

/// Tick someone off at the hand-out under way, within what's left for them.
pub fn give(input: GiveInput) -> ExternResult<ActionHash> {
    let me = agent_info()?.agent_initial_pubkey;
    let v = view(input.batch.clone())?.ok_or_else(|| guest("This isn't in stock."))?;
    let now = sys_time()?;
    let under_way = v
        .hand_out
        .as_ref()
        .is_some_and(|h| h.activity == input.activity && h.starts_at <= now && now <= h.ends_at);
    if !under_way {
        return Err(guest(
            "People are ticked off while the hand-out is under way.",
        ));
    }
    let Some(pos) = v.order.iter().position(|a| a == &input.agent) else {
        return Err(guest("They're not on the list."));
    };
    let theirs = v.ticks.iter().filter(|t| t.who == input.agent);
    if theirs.clone().any(|t| !t.disputed) {
        return Err(guest("They're already ticked off at this hand-out."));
    }
    if input.agent != me && theirs.clone().any(|t| t.by == me) {
        return Err(guest(
            "They said they didn't get one. Talk it through; they can tick themselves.",
        ));
    }
    let amount = input.amount.unwrap_or(v.share).max(1);
    let limit = if input.agent != me {
        v.left
    } else if pos < v.given {
        v.spare.map(|s| s.saturating_add(v.share))
    } else {
        v.spare
    };
    match limit {
        Some(0) => Err(guest("Nothing's left at this hand-out.")),
        Some(l) if amount > l => Err(guest(&format!("Only {l} left for them."))),
        _ => write_tick(
            &TickInput {
                activity: input.activity,
                batch: input.batch,
                agent: input.agent,
            },
            amount,
        ),
    }
}
