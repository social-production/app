//! Reading ahead (ADR 0193). A phone holds nothing of other people's, so each read is a trip to
//! another computer, 180 ms on mobile data, and a page that reads its lists one after another
//! waits that long for each. A call that knows which lists it will need asks for all of them at
//! once here first; [`crate::get_links`] then answers the same query from what came.
//!
//! Only for calls that write nothing: what was read ahead wouldn't show the call's own writes.

use std::cell::RefCell;

use hdk::prelude::*;

thread_local! {
    /// A zome call has its own WASM instance, so this lasts for that call only.
    static AHEAD: RefCell<Vec<(LinkQuery, Vec<Link>)>> = const { RefCell::new(Vec::new()) };
}

/// Read the links of `queries` now, and with `records` the records they point at too (this node
/// keeps those, so reading them later costs no trip).
pub fn look_ahead(queries: Vec<LinkQuery>, records: bool) -> ExternResult<()> {
    let new: Vec<LinkQuery> = queries.into_iter().filter(|q| known(q).is_none()).collect();
    if new.is_empty() {
        return Ok(());
    }
    let found = crate::get_links_many(new.clone(), GetStrategy::default())?;
    if records {
        let mut targets: Vec<ActionHash> = found
            .iter()
            .flatten()
            .filter_map(|l| l.target.clone().into_action_hash())
            .collect();
        targets.sort();
        targets.dedup();
        crate::records(targets)?;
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

fn same(a: &LinkQuery, b: &LinkQuery) -> bool {
    a.base == b.base
        && a.link_type == b.link_type
        && a.tag_prefix == b.tag_prefix
        && a.after == b.after
        && a.before == b.before
        && a.author == b.author
}
