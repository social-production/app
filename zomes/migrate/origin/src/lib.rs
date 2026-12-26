//! Readers' side of ADR 0131 and 0146. A record moved to a new network, by its author or by
//! someone carrying it for them, is written again "now" and possibly by someone else; what
//! people should see is who first wrote it and when. Coordinators call these instead of
//! reading `author`/`timestamp` straight off an action or a link.
//!
//! Each check reads the action before the record (where a proof would be), so reads of
//! records nobody moved cost one extra local lookup. If that lookup fails the record is shown
//! as it is, never hidden.
//!
//! Lookups here use `get`, never `must_get_*`: in a zome call a failed `must_get_*` aborts the
//! whole call (the guest can't catch it), so one neighbour not yet moved would break a page.

//!
//! Lookups go to the host in batches and each proof is looked for once (ADR 0167): a page of
//! linked records used to cost up to four host reads per record, one after another. A zome call
//! has its own WASM instance, so what is remembered here lasts for that call only, and whether
//! an action is a proof never changes.

use std::cell::RefCell;
use std::collections::BTreeMap;
use std::rc::Rc;

use hdk::prelude::*;
use migrate_proof::{Before, Lookup, MigratedFrom, Origin};
use pass_proof::Cut;

mod ahead;
mod links;
mod own;
mod removed;
pub use ahead::look_ahead;
pub use links::{get_links, get_links_except, get_links_many, get_links_where};
pub use own::{cuts_of, devices_of, known_here, letterboxes_of, HealthLink, KnownHere};
use removed::cut_off;
pub use removed::{counting, delete_counts};

thread_local! {
    /// Whether an action, found once in this call, is a proof of migration.
    static PROOFS: RefCell<BTreeMap<ActionHash, Option<Before>>> =
        const { RefCell::new(BTreeMap::new()) };
    /// Passes found once in this call: a person's records all cite the same few (ADR 0175).
    static PASSES: RefCell<BTreeMap<ActionHash, Action>> = const { RefCell::new(BTreeMap::new()) };
    /// The devices each person removed, once asked for.
    static CUTS: RefCell<BTreeMap<AgentPubKey, Vec<Cut>>> = const { RefCell::new(BTreeMap::new()) };
}

/// `get` for many records at once, in the order asked, with the lookups `origin` needs for
/// them done too. What a device wrote after its person removed it reads as not found (ADR 0175).
pub fn records(hashes: Vec<ActionHash>) -> ExternResult<Vec<Option<Record>>> {
    Ok(fetched(hashes)?
        .into_iter()
        .map(|r| r.filter(|r| !cut_off(r)))
        .collect())
}

/// [`records`], leaving out what validators refused (ADR 0191), and what they haven't judged yet. Our
/// copy of Holochain leaves refused records out of every read by now (ADR 0194); this still asks, so
/// that a decision never rests on a vote nobody has checked.
pub fn valid_records(hashes: Vec<ActionHash>) -> ExternResult<Vec<Option<Record>>> {
    let known: Vec<_> = hashes.iter().map(ahead::checked).collect();
    let unknown = hashes.into_iter().zip(&known);
    let unknown: Vec<ActionHash> = unknown
        .filter(|(_, known)| known.is_none())
        .map(|(hash, _)| hash)
        .collect();
    let mut read = judged(unknown)?.into_iter();
    Ok(known
        .into_iter()
        .map(|known| known.unwrap_or_else(|| read.next().flatten()))
        .collect())
}

fn judged(hashes: Vec<ActionHash>) -> ExternResult<Vec<Option<Record>>> {
    if hashes.is_empty() {
        return Ok(Vec::new());
    }
    let inputs = hashes
        .into_iter()
        .map(|h| GetInput::new(h.into(), GetOptions::default()))
        .collect();
    let records: Vec<Option<Record>> = HDK
        .with(|h| h.borrow().get_details(inputs))?
        .into_iter()
        .map(|details| match details {
            Some(Details::Record(d))
                if d.validation_status == ValidationStatus::Valid && d.deletes.is_empty() =>
            {
                Some(d.record)
            }
            _ => None,
        })
        .collect();
    prepare(&records);
    Ok(records
        .into_iter()
        .map(|r| r.filter(|r| !cut_off(r)))
        .collect())
}

fn fetched(hashes: Vec<ActionHash>) -> ExternResult<Vec<Option<Record>>> {
    let records = get_many(hashes)?;
    prepare(&records);
    Ok(records)
}

/// Do the lookups [`origin`] needs for `records` in one go. For records read some other way (the
/// caller's own chain, a local copy): asking `origin` about each alone costs a host read each.
pub fn prepare(records: &[Option<Record>]) {
    note(records);
    let before = records
        .iter()
        .flatten()
        .filter_map(|r| r.action().prev_action().cloned())
        .collect();
    look_for_proofs(before);
    look_for_passes(records);
}

/// Remember which of `records` are proofs. A link follows its message on the author's chain and the
/// next message often follows that link, so what was just read is often the action before another.
fn note(records: &[Option<Record>]) {
    PROOFS.with(|p| {
        let mut known = p.borrow_mut();
        for record in records.iter().flatten() {
            // An entry left out of what was read can't say whether it is a proof.
            let told = record.entry().as_option().is_some()
                || !matches!(record.action().data, ActionData::Create(_));
            if told && !known.contains_key(record.action_address()) {
                known.insert(
                    record.action_address().clone(),
                    migrate_proof::before_in(record),
                );
            }
        }
    });
}

/// Get the passes `records` cite, and what their people removed, in one read each. A moved record
/// needs no pass: the proof before it says whose it is, and the pass it cites is one of an earlier
/// network, which nobody here has.
fn look_for_passes(records: &[Option<Record>]) {
    let mut wanted: Vec<ActionHash> = records
        .iter()
        .flatten()
        .filter(|r| moved_from(r.action()).is_none())
        .filter_map(pass_proof::cited_by)
        .collect();
    wanted.sort();
    wanted.dedup();
    PASSES.with(|p| wanted.retain(|h| !p.borrow().contains_key(h)));
    if !wanted.is_empty() {
        if let Ok(found) = get_many(wanted.clone()) {
            PASSES.with(|p| {
                let mut known = p.borrow_mut();
                for (hash, record) in wanted.into_iter().zip(found) {
                    if let Some(record) = record {
                        known.insert(hash, record.action().clone());
                    }
                }
            });
        }
    }
    removed::look_for_cuts(records);
}

/// The proof right before `action`, when it is a moved record's and was looked for.
fn moved_from(action: &Action) -> Option<Rc<MigratedFrom>> {
    let prev = action.prev_action()?;
    PROOFS.with(|p| match p.borrow().get(prev) {
        Some(Some(Before::Migrated(proof))) => Some(proof.clone()),
        _ => None,
    })
}

/// The start of the chain `device` wrote on, if something read in this call cited or carried it.
#[must_use]
pub fn start_seen(device: &AgentPubKey) -> Option<Action> {
    let native = PASSES.with(|p| p.borrow().values().find(|s| s.author() == device).cloned());
    native.or_else(|| {
        PROOFS.with(|p| {
            p.borrow().values().find_map(|before| match before {
                Some(Before::Migrated(proof)) if proof.action.author() == device => {
                    proof.start.as_ref().map(|s| s.action.clone())
                }
                _ => None,
            })
        })
    })
}

/// Look up which of `hashes` are proofs, all in one host read, for `proof` to answer from.
fn look_for_proofs(hashes: Vec<ActionHash>) {
    let mut unknown: Vec<ActionHash> = PROOFS.with(|p| {
        let known = p.borrow();
        hashes
            .into_iter()
            .filter(|h| !known.contains_key(h))
            .collect()
    });
    unknown.sort();
    unknown.dedup();
    let Ok(found) = get_many(unknown.clone()) else {
        return;
    };
    PROOFS.with(|p| {
        let mut known = p.borrow_mut();
        for (hash, record) in unknown.into_iter().zip(found) {
            // One not found may still arrive: only what was seen is remembered.
            if let Some(record) = record {
                known.insert(hash, migrate_proof::before_in(&record));
            }
        }
    });
}

fn get_many(hashes: Vec<ActionHash>) -> ExternResult<Vec<Option<Record>>> {
    if hashes.is_empty() {
        return Ok(Vec::new());
    }
    let inputs = hashes
        .into_iter()
        .map(|h| GetInput::new(h.into(), GetOptions::default()))
        .collect();
    HDK.with(|h| h.borrow().get(inputs))
}

/// Who first wrote `record` (its author's, unless someone carried it for them).
#[must_use]
pub fn author(record: &Record) -> AgentPubKey {
    origin(record).author
}

/// When `record` was first written.
#[must_use]
pub fn time(record: &Record) -> Timestamp {
    origin(record).time
}

/// Who first wrote `record`, and when.
#[must_use]
pub fn origin(record: &Record) -> Origin {
    migrate_proof::record_origin_by(record, FIND).unwrap_or_else(|_| Origin {
        author: record.action().author().clone(),
        time: record.action().timestamp(),
        carried: false,
        moved: false,
    })
}

/// A fetched link or delete action's original author and time (`get_links_details` and the
/// like hand these back without their records).
#[must_use]
pub fn action(action: &Action) -> Origin {
    migrate_proof::action_origin_by(action, FIND).unwrap_or_else(|_| Origin {
        author: action.author().clone(),
        time: action.timestamp(),
        carried: false,
        moved: false,
    })
}

const FIND: Lookup<'static> = Lookup {
    before: &before,
    pass: &pass,
};

fn pass(hash: &ActionHash) -> ExternResult<Option<Action>> {
    if let Some(known) = PASSES.with(|p| p.borrow().get(hash).cloned()) {
        return Ok(Some(known));
    }
    let Some(record) = get(hash.clone(), GetOptions::default())? else {
        return Ok(None);
    };
    let action = record.action().clone();
    PASSES.with(|p| p.borrow_mut().insert(hash.clone(), action.clone()));
    Ok(Some(action))
}

/// What the action at `hash` says, if it can be found now; a failed lookup reads as nothing.
fn before(hash: &ActionHash) -> ExternResult<Option<Before>> {
    look_for_proofs(vec![hash.clone()]);
    Ok(PROOFS.with(|p| p.borrow().get(hash).cloned().flatten()))
}
