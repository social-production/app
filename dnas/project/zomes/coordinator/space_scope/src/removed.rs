//! Spaces a moderator removed (ADR 0184). The discussion zome's `Takedowns` links say where to
//! look; most spaces have none, which one read here shows without calling another zome.

use std::collections::BTreeSet;

use hdk::prelude::*;

use crate::{guest, In};

/// `discussion_integrity::LinkTypes::Takedowns` as `dna.yaml` numbers it (the discussion zome
/// checks that it still is).
fn takedowns() -> LinkTypeFilter {
    LinkTypeFilter::single_type(ZomeIndex(2), LinkType(4))
}

/// Which of `spaces` are removed now.
pub fn removed(spaces: &[ActionHash]) -> ExternResult<BTreeSet<ActionHash>> {
    let queries = spaces
        .iter()
        .map(|s| LinkQuery::new(s.clone(), takedowns()))
        .collect();
    let found = migrate_origin::get_links_many(queries, GetStrategy::default())?;
    let mut out = BTreeSet::new();
    for (space, links) in spaces.iter().zip(found) {
        // A removed comment's link is on its space too; only one about the space itself counts.
        let own = AnyLinkableHash::from(space.clone());
        if links.iter().any(|l| l.target == own) && confirmed(space)? {
            out.insert(space.clone());
        }
    }
    Ok(out)
}

fn confirmed(space: &ActionHash) -> ExternResult<bool> {
    let input = In {
        space: Some(space.clone()),
        input: (),
    };
    match call(
        CallTargetCell::Local,
        ZomeName::from("discussion"),
        "space_removed".into(),
        None,
        input,
    )? {
        ZomeCallResponse::Ok(io) => io.decode().map_err(|e| wasm_error!(e)),
        other => Err(guest(&format!("discussion/space_removed: {other:?}"))),
    }
}
