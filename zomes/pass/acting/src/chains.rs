//! What the caller wrote here, wherever it is: on this device's chain, on their other devices', and
//! on the chains of people who carried their records through a network reset (ADR 0175, 0188).

use std::cell::RefCell;
use std::rc::Rc;

use hdk::prelude::*;
use migrate_origin::KnownHere;
use pass_proof::{Carried, CarriedRecord};

use crate::{activity, me, pass};

#[derive(Clone)]
struct Elsewhere {
    devices: Vec<AgentPubKey>,
    carried: Vec<CarriedRecord>,
}

/// A question, and what it found.
type Found = (ChainQueryFilter, Rc<Vec<Record>>);

thread_local! {
    /// Asked for once per zome call.
    static ELSEWHERE: RefCell<Option<Elsewhere>> = const { RefCell::new(None) };
    /// In a call that writes nothing: what `query` found, by what was asked.
    static FOUND: RefCell<Option<Vec<Found>>> = const { RefCell::new(None) };
}

/// Start a call that writes nothing: [`query`] then reads the caller's chain once for each
/// question. Each reading goes through everything they ever wrote here, and one project page
/// asked for all their links six times over (ADR 0205).
pub fn only_reading() {
    FOUND.with(|f| {
        f.borrow_mut().get_or_insert_with(Vec::new);
    });
}

/// From here on the call writes, so its questions are asked anew.
pub fn now_writing() {
    FOUND.with(|f| *f.borrow_mut() = None);
}

fn found_before(filter: &ChainQueryFilter) -> Option<Rc<Vec<Record>>> {
    FOUND.with(|f| {
        let found = f.borrow();
        let (_, records) = found.as_ref()?.iter().find(|(asked, _)| asked == filter)?;
        Some(records.clone())
    })
}

/// Where else the caller's records are; nowhere when their key is the person.
fn elsewhere() -> ExternResult<Elsewhere> {
    if let Some(known) = ELSEWHERE.with(|e| e.borrow().clone()) {
        return Ok(known);
    }
    let found = if pass()?.is_none() {
        Elsewhere {
            devices: Vec::new(),
            carried: Vec::new(),
        }
    } else {
        let KnownHere {
            mut devices,
            carried,
        } = migrate_origin::known_here(&me()?)?;
        let this = agent_info()?.agent_initial_pubkey;
        devices.retain(|d| d != &this);
        devices.sort();
        devices.dedup();
        Elsewhere {
            devices,
            carried: listed(carried)?,
        }
    };
    ELSEWHERE.with(|e| *e.borrow_mut() = Some(found.clone()));
    Ok(found)
}

fn listed(lists: Vec<ActionHash>) -> ExternResult<Vec<CarriedRecord>> {
    let mut out = Vec::new();
    if lists.is_empty() {
        return Ok(out);
    }
    for record in migrate_origin::records(lists)?.into_iter().flatten() {
        if let Ok(Some(list)) = record.entry().to_app_option::<Carried>() {
            out.extend(list.records);
        }
    }
    Ok(out)
}

/// The caller's records others carried here, as listed.
pub fn carried() -> ExternResult<Vec<CarriedRecord>> {
    Ok(elsewhere()?.carried)
}

/// Whether a question about someone's chain is about a record like this one.
fn asked(filter: &ChainQueryFilter, record: &CarriedRecord) -> bool {
    let kind = filter.action_type.as_ref();
    let entry = filter.entry_type.as_ref();
    kind.is_none_or(|kinds| kinds.contains(&record.kind))
        && entry.is_none_or(|types| {
            record
                .entry_type
                .as_ref()
                .is_some_and(|t| types.contains(t))
        })
}

/// Leave out what this device carried here for other people (ADR 0146): it is on this chain, but
/// theirs. What the caller wrote cites their own pass, so only what cites another is looked at.
fn own(records: Vec<Record>) -> ExternResult<Vec<Record>> {
    let (me, mine) = (me()?, pass()?);
    let foreign = |r: &Record| {
        let cited = pass_proof::cited_by(r);
        cited.is_some() && cited != mine
    };
    let others: Vec<Option<Record>> = records
        .iter()
        .filter(|r| foreign(r))
        .cloned()
        .map(Some)
        .collect();
    if others.is_empty() {
        return Ok(records);
    }
    migrate_origin::prepare(&others);
    Ok(records
        .into_iter()
        .filter(|r| !foreign(r) || migrate_origin::author(r) == me)
        .collect())
}

/// `hdk`'s `query` over everything the caller wrote here, on any of their devices, oldest first,
/// with its entries. This device's own writes are always there; another's show once they arrive, and
/// private entries stay on the device that wrote them. For what belongs to this device's chain
/// alone, use `hdk::prelude::query`.
pub fn query(filter: ChainQueryFilter) -> ExternResult<Vec<Record>> {
    Ok(Rc::unwrap_or_clone(query_shared(filter)?))
}

/// [`query`], for a caller that only looks at what it finds: a call that writes nothing keeps it.
pub fn query_shared(filter: ChainQueryFilter) -> ExternResult<Rc<Vec<Record>>> {
    // Without its entry a record can't say whose it is.
    let filter = filter.include_entries(true);
    if let Some(records) = found_before(&filter) {
        return Ok(records);
    }
    let records = Rc::new(read(filter.clone())?);
    FOUND.with(|f| {
        if let Some(found) = f.borrow_mut().as_mut() {
            found.push((filter, records.clone()));
        }
    });
    Ok(records)
}

fn read(filter: ChainQueryFilter) -> ExternResult<Vec<Record>> {
    let records = own(hdk::prelude::query(filter.clone())?)?;
    let Elsewhere { devices, carried } = elsewhere()?;
    let mut inputs = Vec::new();
    for device in devices {
        // A device that can't be reached now leaves its part out, as any late write is.
        inputs.extend(activity(&device, &filter).into_values());
    }
    inputs.extend(
        carried
            .into_iter()
            .filter(|r| asked(&filter, r))
            .map(|r| r.hash),
    );
    if inputs.is_empty() {
        return Ok(records);
    }
    let here: std::collections::BTreeSet<ActionHash> =
        records.iter().map(|r| r.action_address().clone()).collect();
    inputs.sort();
    inputs.dedup();
    inputs.retain(|hash| !here.contains(hash));
    let found = migrate_origin::records(inputs)?.into_iter().flatten();
    // Another device's chain, too, may hold what it carried for others.
    let more = own(found.collect())?;
    // What was carried here comes when it was first written: it may have arrived only just now.
    let mut dated: Vec<(Timestamp, Record)> = Vec::with_capacity(records.len() + more.len());
    dated.extend(records.into_iter().map(|r| (r.action().timestamp(), r)));
    dated.extend(more.into_iter().map(|r| (migrate_origin::time(&r), r)));
    dated.sort_by_key(|(at, _)| *at);
    Ok(dated.into_iter().map(|(_, r)| r).collect())
}
