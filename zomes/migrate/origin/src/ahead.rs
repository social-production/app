//! Reading ahead (ADR 0193). A phone holds nothing of other people's, so each read is a trip to
//! another computer, 180 ms on mobile data, and a page that reads its lists one after another
//! waits that long for each. A call that knows which lists it will need asks for all of them at
//! once here first; [`crate::get_links`] then answers the same query from what came.
//!
//! Only for calls that write nothing: what was read ahead wouldn't show the call's own writes.

use std::cell::RefCell;
use std::collections::BTreeMap;

use hdk::prelude::*;

thread_local! {
    /// A zome call has its own WASM instance, so this lasts for that call only.
    static AHEAD: RefCell<Vec<(LinkQuery, Vec<Link>)>> = const { RefCell::new(Vec::new()) };
    /// What [`crate::valid_records`] found for them.
    static CHECKED: RefCell<BTreeMap<ActionHash, Option<Record>>> =
        const { RefCell::new(BTreeMap::new()) };
}

/// Read the links of `queries` now, and with `records` the records they point at too, each with its
/// verdict and its link's: [`crate::valid_records`] then answers from those, without a trip for each
/// decision's votes (ADR 0191).
pub fn look_ahead(queries: Vec<LinkQuery>, records: bool) -> ExternResult<()> {
    let new: Vec<LinkQuery> = queries.into_iter().filter(|q| known(q).is_none()).collect();
    if new.is_empty() {
        return Ok(());
    }
    let found = crate::get_links_many(new.clone(), GetStrategy::default())?;
    if records {
        let links = found.iter().flatten();
        let mut wanted: Vec<ActionHash> = links
            .flat_map(|l| {
                let made = Some(l.create_link_hash.clone());
                [l.target.clone().into_action_hash(), made]
            })
            .flatten()
            .collect();
        wanted.sort();
        wanted.dedup();
        let checked = crate::valid_records(wanted.clone())?;
        CHECKED.with(|c| c.borrow_mut().extend(wanted.into_iter().zip(checked)));
    }
    AHEAD.with(|a| a.borrow_mut().extend(new.into_iter().zip(found)));
    Ok(())
}

/// The links of `query`, if they were read ahead in this call.
pub(crate) fn known(query: &LinkQuery) -> Option<Vec<Link>> {
    AHEAD.with(|a| {
        a.borrow()
            .iter()
            .find(|(q, _)| same(q, query))
            .map(|(_, links)| links.clone())
    })
}

/// Whether the record at `hash` was read ahead in this call, with its verdict.
pub(crate) fn is_checked(hash: &ActionHash) -> bool {
    CHECKED.with(|c| c.borrow().contains_key(hash))
}

/// That record, unless it doesn't count.
pub(crate) fn checked(hash: &ActionHash) -> Option<Record> {
    CHECKED.with(|c| c.borrow().get(hash).cloned().flatten())
}

fn same(a: &LinkQuery, b: &LinkQuery) -> bool {
    a.base == b.base
        && a.link_type == b.link_type
        && a.tag_prefix == b.tag_prefix
        && a.after == b.after
        && a.before == b.before
        && a.author == b.author
}
