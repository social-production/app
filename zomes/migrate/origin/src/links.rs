//! `hdk`'s `get_links` as people see it: who first made each link, and when.

use std::collections::BTreeMap;

use hdk::prelude::*;

use crate::{action, cut_off, fetched, moved_from};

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
    resolve(&mut found);
    Ok(found)
}

/// [`get_links`] without the links to what `held` names, which the caller has already: a list of
/// their own messages costs a look-up for each link otherwise.
pub fn get_links_except(
    query: LinkQuery,
    strategy: GetStrategy,
    held: impl Fn(&AnyLinkableHash) -> bool,
) -> ExternResult<Vec<Link>> {
    let input = GetLinksInput::from_query(query, strategy);
    let mut found = HDK.with(|h| h.borrow().get_links(vec![input]))?;
    for list in &mut found {
        list.retain(|l| !held(&l.target));
    }
    resolve(&mut found);
    Ok(found.pop().unwrap_or_default())
}

/// Give each link its original's author and time, and leave out a removed device's and a second
/// copy of one that two people carried here.
fn resolve(found: &mut [Vec<Link>]) {
    let mut links: Vec<&mut Link> = found.iter_mut().flatten().collect();
    let made: Vec<ActionHash> = links.iter().map(|l| l.create_link_hash.clone()).collect();
    // A lookup that fails shows the links as they are; a removed device's are left out.
    let mut gone = Vec::new();
    let mut copies: BTreeMap<Vec<u8>, (bool, Timestamp, ActionHash)> = BTreeMap::new();
    for (link, record) in links.iter_mut().zip(fetched(made).unwrap_or_default()) {
        let Some(record) = record else { continue };
        if cut_off(&record) {
            gone.push(link.create_link_hash.clone());
        }
        if let Some(proof) = moved_from(record.action()) {
            // As `migrate::proof::moved_to` picks: the author's own, else the earliest.
            let carried = proof.action.author() != record.action().author();
            let this = (carried, link.timestamp, link.create_link_hash.clone());
            let original = proof.signature.0.to_vec();
            match copies.get_mut(&original) {
                Some(kept) if *kept <= this => gone.push(this.2),
                Some(kept) => gone.push(std::mem::replace(kept, this).2),
                None => drop(copies.insert(original, this)),
            }
        }
        let origin = action(record.action());
        link.author = origin.author;
        link.timestamp = origin.time;
    }
    for link in links {
        let own = pass_proof::own_tag(&link.tag).len();
        link.tag.0.truncate(own);
    }
    if !gone.is_empty() {
        for list in found {
            list.retain(|l| !gone.contains(&l.create_link_hash));
        }
    }
}
