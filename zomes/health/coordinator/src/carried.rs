//! After a network reset (ADR 0131), a person's own list of the records others had already moved here
//! for them, or that their other devices wrote (ADR 0188). Those are on other chains, and much of
//! what the app shows a person about themselves is read from their own.

use std::collections::BTreeSet;

use hdk::prelude::*;
use health_integrity::{Carried, CarriedRecord, EntryTypes, LinkTypes};
use pass_proof::CARRIED_MAX;

/// Note which of `records` are the caller's and not on this device's chain. Those noted before are
/// left out, so it is safe to repeat. Returns how many were new.
#[hdk_extern]
pub fn note_carried(records: Vec<ActionHash>) -> ExternResult<usize> {
    if acting::pass()?.is_none() {
        return Ok(0);
    }
    let known: BTreeSet<ActionHash> = acting::carried()?.into_iter().map(|r| r.hash).collect();
    let (me, this) = (acting::me()?, agent_info()?.agent_initial_pubkey);
    let wanted = records.into_iter().filter(|r| !known.contains(r)).collect();
    let mut new: Vec<CarriedRecord> = Vec::new();
    for record in migrate_origin::records(wanted)?.into_iter().flatten() {
        let action = record.action();
        if action.author() != &this && migrate_origin::author(&record) == me {
            new.push(CarriedRecord {
                hash: record.action_address().clone(),
                kind: action.action_type(),
                entry_type: action.entry_type().cloned(),
            });
        }
    }
    for part in new.chunks(CARRIED_MAX) {
        let records = part.to_vec();
        let list = create_entry(EntryTypes::Carried(Carried { records }))?;
        acting::create_link(me.clone(), list, LinkTypes::Carried, ())?;
    }
    Ok(new.len())
}

/// What the caller noted here, to note again after the next reset.
#[hdk_extern]
pub fn carried_here(_: ()) -> ExternResult<Vec<ActionHash>> {
    Ok(acting::carried()?.into_iter().map(|r| r.hash).collect())
}

/// The caller's notes with what they say (`acting::keep`). A note about a record names it by its
/// hash, sealed, so only their own device can write it again in a new network.
#[hdk_extern]
pub fn own_notes(_: ()) -> ExternResult<Vec<acting::Note>> {
    let notes = acting::opened(&acting::me()?)?;
    let dated = |(_, at, note)| acting::Note {
        at: Some(at),
        ..note
    };
    Ok(notes.into_iter().map(dated).collect())
}
