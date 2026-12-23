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

use hdk::prelude::*;
use migrate_proof::{Before, Lookup, Origin};

thread_local! {
    /// Whether an action, found once in this call, is a proof of migration.
    static PROOFS: RefCell<BTreeMap<ActionHash, Option<Before>>> =
        const { RefCell::new(BTreeMap::new()) };
    /// Passes found once in this call: a person's records all cite the same few (ADR 0175).
    static PASSES: RefCell<BTreeMap<ActionHash, Action>> = const { RefCell::new(BTreeMap::new()) };
}

/// `get_links`, with each link's author and time its original's, the author a person rather than
/// a device, and the tag without its citation (ADR 0175).
pub fn get_links(query: LinkQuery, strategy: GetStrategy) -> ExternResult<Vec<Link>> {
    Ok(get_links_many(vec![query], strategy)?
        .pop()
        .unwrap_or_default())
}

/// [`get_links`] for many queries in one host read: each query's links, in the order asked.
pub fn get_links_many(
    queries: Vec<LinkQuery>,
    strategy: GetStrategy,
) -> ExternResult<Vec<Vec<Link>>> {
    let inputs = queries
        .into_iter()
        .map(|q| GetLinksInput::from_query(q, strategy))
        .collect();
    let mut found = HDK.with(|h| h.borrow().get_links(inputs))?;
    let mut links: Vec<&mut Link> = found.iter_mut().flatten().collect();
    let made = links.iter().map(|l| l.create_link_hash.clone()).collect();
    // A lookup that fails shows the links as they are.
    let records = records(made).unwrap_or_default();
    for (link, record) in links.iter_mut().zip(records) {
        let Some(record) = record else { continue };
        let origin = action(record.action());
        link.author = origin.author;
        link.timestamp = origin.time;
    }
    for link in links {
        let own = pass_proof::own_tag(&link.tag).len();
        link.tag.0.truncate(own);
    }
    Ok(found)
}

/// `get` for many records at once, in the order asked, with the lookups `origin` needs for
/// them done too.
pub fn records(hashes: Vec<ActionHash>) -> ExternResult<Vec<Option<Record>>> {
    let records = get_many(hashes)?;
    let before = records
        .iter()
        .flatten()
        .filter_map(|r| r.action().prev_action().cloned())
        .collect();
    look_for_proofs(before);
    Ok(records)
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
