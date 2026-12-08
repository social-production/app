//! Ticks at a hand-out and disputes of them (ADR 0141, owner 9 Dec). The receiver ticks
//! themselves, or someone who took a role at the hand-out ticks them; either says how much they
//! took. A disputed tick doesn't count, so its receiver stays on the list.

use hdk::prelude::*;
use project_integrity::{Activity, LinkTypes};
use sp_distribution::{parse_tick, tick_tag};

use crate::reads::Found;

/// Someone ticked off at a hand-out.
pub struct Tick {
    pub link: ActionHash,
    pub activity: ActionHash,
    pub who: AgentPubKey,
    pub by: AgentPubKey,
    pub amount: u32,
    pub at: Timestamp,
    /// Who disputed it (nobody when it stands).
    pub disputed_by: Vec<AgentPubKey>,
}

impl Tick {
    pub fn stands(&self) -> bool {
        self.disputed_by.is_empty()
    }
    pub fn by_self(&self) -> bool {
        self.by == self.who
    }
}

#[derive(Serialize, Deserialize, Debug)]
pub struct TickInput {
    pub activity: ActionHash,
    pub agent: AgentPubKey,
}

pub fn guest(message: &str) -> WasmError {
    wasm_error!(WasmErrorInner::Guest(message.into()))
}

fn links(base: &ActionHash, kind: LinkTypes) -> ExternResult<Vec<Link>> {
    get_links(
        LinkQuery::try_new(base.clone(), kind)?,
        GetStrategy::default(),
    )
}

/// Every tick at these hand-outs, with who disputed each.
pub fn ticks(hand_outs: &[Found<Activity>]) -> ExternResult<Vec<Tick>> {
    let mut out = Vec::new();
    for a in hand_outs {
        let disputes = links(&a.hash, LinkTypes::Disputed)?;
        for l in links(&a.hash, LinkTypes::HandedOver)? {
            let (Some(who), Some((amount, _))) =
                (l.target.into_agent_pub_key(), parse_tick(&l.tag.0))
            else {
                continue;
            };
            let disputed_by = disputes
                .iter()
                .filter(|d| {
                    d.target.clone().into_action_hash().as_ref() == Some(&l.create_link_hash)
                })
                .map(|d| d.author.clone())
                .collect();
            out.push(Tick {
                link: l.create_link_hash,
                activity: a.hash.clone(),
                who,
                by: l.author,
                amount,
                at: l.timestamp,
                disputed_by,
            });
        }
    }
    Ok(out)
}

/// The caller's live `Assignments` link at `activity`: they took a role at that hand-out.
pub fn my_role(activity: &ActionHash) -> ExternResult<Option<ActionHash>> {
    let me = agent_info()?.agent_initial_pubkey;
    Ok(links(activity, LinkTypes::Assignments)?
        .into_iter()
        .find(|l| l.author == me)
        .map(|l| l.create_link_hash))
}

/// Write a tick: the receiver for themselves, or a role holder citing their role.
pub fn write_tick(input: &TickInput, amount: u32) -> ExternResult<ActionHash> {
    let me = agent_info()?.agent_initial_pubkey;
    let role =
        if input.agent == me {
            None
        } else {
            Some(my_role(&input.activity)?.ok_or_else(|| {
                guest("Only whoever took a role at this hand-out ticks people off.")
            })?)
        };
    let tag = tick_tag(amount, role.as_ref().map(HoloHash::get_raw_39));
    create_link(
        input.activity.clone(),
        input.agent.clone(),
        LinkTypes::HandedOver,
        LinkTag::new(tag),
    )
}

/// Undo your own tick (a mistake): they go back on the list where they were.
pub fn undo(input: &TickInput) -> ExternResult<()> {
    let me = agent_info()?.agent_initial_pubkey;
    for l in links(&input.activity, LinkTypes::HandedOver)? {
        if l.author == me && l.target.into_agent_pub_key().as_ref() == Some(&input.agent) {
            delete_link(l.create_link_hash, GetOptions::default())?;
        }
    }
    Ok(())
}

#[derive(Serialize, Deserialize, Debug)]
pub struct DisputeInput {
    pub activity: ActionHash,
    pub tick: ActionHash,
}

/// "That didn't happen": the receiver disputes a role holder's tick, or a role holder a
/// receiver's own. Integrity checks who may.
pub fn dispute(input: DisputeInput) -> ExternResult<ActionHash> {
    let me = agent_info()?.agent_initial_pubkey;
    let tick = links(&input.activity, LinkTypes::HandedOver)?
        .into_iter()
        .find(|l| l.create_link_hash == input.tick)
        .ok_or_else(|| guest("That tick is gone."))?;
    let receiver = tick.target.into_agent_pub_key();
    let tag = if receiver.as_ref() == Some(&me) {
        if tick.author == me {
            return Err(guest("Undo your own tick instead."));
        }
        Vec::new()
    } else if receiver.as_ref() == Some(&tick.author) {
        let role = my_role(&input.activity)?
            .ok_or_else(|| guest("Only whoever took a role at this hand-out disputes it."))?;
        role.get_raw_39().to_vec()
    } else {
        return Err(guest("Only the receiver disputes someone else's tick."));
    };
    create_link(
        input.activity,
        input.tick,
        LinkTypes::Disputed,
        LinkTag::new(tag),
    )
}

/// Withdraw your own dispute.
pub fn undo_dispute(input: DisputeInput) -> ExternResult<()> {
    let me = agent_info()?.agent_initial_pubkey;
    for l in links(&input.activity, LinkTypes::Disputed)? {
        if l.author == me && l.target.into_action_hash().as_ref() == Some(&input.tick) {
            delete_link(l.create_link_hash, GetOptions::default())?;
        }
    }
    Ok(())
}
