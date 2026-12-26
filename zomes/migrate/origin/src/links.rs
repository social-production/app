//! Links as readers show them: with who first made each, and when.

use hdk::prelude::*;

use crate::{action, ahead, cut_off, fetched};

/// `get_links`, with each link's author and time its original's, the author a person rather than
/// a device, and the tag without its citation (ADR 0175).
pub fn get_links(query: LinkQuery, strategy: GetStrategy) -> ExternResult<Vec<Link>> {
    if let Some(links) = ahead::known(&query) {
        return Ok(links);
    }
    Ok(get_links_many(vec![query], strategy)?
        .pop()
        .unwrap_or_default())
}

/// [`get_links`] for many queries in one host read: each query's links, in the order asked.
pub fn get_links_many(
    queries: Vec<LinkQuery>,
    strategy: GetStrategy,
) -> ExternResult<Vec<Vec<Link>>> {
    get_links_where(queries, strategy, |_| true)
}

/// [`get_links_many`], keeping only the links `keep` says yes to, by what the link itself holds
/// (its target, not yet its original author). The rest cost no lookup: a busy list can hold one
/// link per person and hour where a page asks about five people (ADR 0193).
pub fn get_links_where(
    queries: Vec<LinkQuery>,
    strategy: GetStrategy,
    keep: impl Fn(&Link) -> bool,
) -> ExternResult<Vec<Vec<Link>>> {
    let inputs = queries
        .into_iter()
        .map(|q| GetLinksInput::from_query(q, strategy))
        .collect();
    let mut found = HDK.with(|h| h.borrow().get_links(inputs))?;
    for list in &mut found {
        list.retain(|l| keep(l));
    }
    let mut links: Vec<&mut Link> = found.iter_mut().flatten().collect();
    let made: Vec<ActionHash> = links.iter().map(|l| l.create_link_hash.clone()).collect();
    // A lookup that fails shows the links as they are; a removed device's are left out.
    let mut gone = Vec::new();
    for (link, record) in links.iter_mut().zip(fetched(made).unwrap_or_default()) {
        let Some(record) = record else { continue };
        if cut_off(&record) {
            gone.push(link.create_link_hash.clone());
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
        for list in &mut found {
            list.retain(|l| !gone.contains(&l.create_link_hash));
        }
    }
    Ok(found)
}

/// [`get_links`] without the links to what `held` names, which the caller has already: a list of
/// their own messages costs a look-up for each link otherwise.
pub fn get_links_except(
    query: LinkQuery,
    strategy: GetStrategy,
    held: impl Fn(&AnyLinkableHash) -> bool,
) -> ExternResult<Vec<Link>> {
    Ok(
        get_links_where(vec![query], strategy, |l| !held(&l.target))?
            .pop()
            .unwrap_or_default(),
    )
}
