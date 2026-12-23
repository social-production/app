//! Founding seats (ADR 0135): the seed gives one to each of the first `founding_seats`
//! accounts it signs up, and a seated agent is a founder from then on.

use acting::{create_entry, create_link};
use hdk::prelude::*;
use identity_integrity::{
    founder_agents, founding_key, AgentPubKeyB64, DirectoryProperties, EntryTypes, Founder,
    FoundingSeat, LinkTypes, UnitEntryTypes,
};

use crate::records::{action_targets, decode, links, live};

const FOUNDING_PATH: &str = "founding";

fn anchor() -> ExternResult<EntryHash> {
    Path::from(FOUNDING_PATH).path_entry_hash()
}

/// Seated agents and their seat records, given by the founding key, earliest first.
pub fn seated() -> ExternResult<Vec<(AgentPubKey, ActionHash)>> {
    let Some(key) = founding_key()? else {
        return Ok(vec![]);
    };
    let mut seats = vec![];
    for hash in action_targets(links(anchor()?, LinkTypes::FoundingSeats)?) {
        let Some(record) = live(hash.clone())? else {
            continue;
        };
        if migrate_origin::author(&record) != key {
            continue;
        }
        if let Some(seat) = decode::<FoundingSeat>(&record)? {
            seats.push((migrate_origin::time(&record), seat.agent, hash));
        }
    }
    seats.sort_by_key(|(at, ..)| *at);
    Ok(seats
        .into_iter()
        .map(|(_, agent, hash)| (agent, hash))
        .collect())
}

/// Listed founders (test networks) and seated ones (the launch network).
pub fn all_founders() -> ExternResult<Vec<AgentPubKey>> {
    let mut founders = founder_agents()?;
    for (agent, _) in seated()? {
        if !founders.contains(&agent) {
            founders.push(agent);
        }
    }
    Ok(founders)
}

/// The caller's own seat, if it holds one.
pub fn own_seat() -> ExternResult<Option<ActionHash>> {
    let me = agent_info()?.agent_initial_pubkey;
    Ok(seated()?
        .into_iter()
        .find(|(a, _)| a == &me)
        .map(|(_, h)| h))
}

/// Run by the founding key (the seed) for each account it signs up: seats `agent` while seats
/// are left, counted on this chain, so only the first accounts get one. `None` once they're gone.
pub fn give(agent: AgentPubKey) -> ExternResult<Option<ActionHash>> {
    let me = agent_info()?.agent_initial_pubkey;
    if founding_key()?.as_ref() != Some(&me) || agent == me {
        return Ok(None);
    }
    let seats = DirectoryProperties::try_from_dna_properties()?.founding_seats as usize;
    let filter = ChainQueryFilter::new()
        .entry_type(EntryType::App(UnitEntryTypes::FoundingSeat.try_into()?))
        .include_entries(true);
    let given = query(filter)?;
    let already = given
        .iter()
        .filter_map(|r| decode::<FoundingSeat>(r).ok().flatten())
        .any(|s| s.agent == agent);
    if already || given.len() >= seats {
        return Ok(None);
    }
    let hash = create_entry(EntryTypes::FoundingSeat(FoundingSeat { agent }))?;
    create_link(anchor()?, hash.clone(), LinkTypes::FoundingSeats, ())?;
    Ok(Some(hash))
}

/// The network's founders: listed ones, then each founding seat.
#[hdk_extern]
pub fn founders(_: ()) -> ExternResult<Vec<Founder>> {
    let mut founders = DirectoryProperties::try_from_dna_properties()?.founders;
    for (agent, _) in seated()? {
        let agent = AgentPubKeyB64::from(agent).to_string();
        founders.push(Founder {
            name: "Founding seat".into(),
            agent,
        });
    }
    Ok(founders)
}

/// The seed gives the first accounts it signs up a founding seat (ADR 0135).
#[hdk_extern]
pub fn give_founding_seat(agent: AgentPubKey) -> ExternResult<Option<ActionHash>> {
    give(agent)
}
