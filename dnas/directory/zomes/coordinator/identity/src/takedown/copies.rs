//! What the directory itself holds of a removed item's words (ADR 0184), for the seed to erase.

use hdk::prelude::*;
use identity_integrity::{CommentNote, LinkTypes};

use super::api::CopiesInput;
use crate::records::{decode, links, live};

pub fn of(q: CopiesInput) -> ExternResult<Vec<EntryHash>> {
    let mut out = Vec::new();
    if let Some(listing) = q.listing {
        // The action stays when its entry goes. Its updates are only found while the entry is
        // here: one made after that is never shown (`listings::get`), but isn't erased (ADR 0184).
        out.extend(entry_of(must_get_action(listing.clone())?.action()));
        if let Some(Details::Record(d)) = get_details(listing, GetOptions::local())? {
            out.extend(d.updates.iter().filter_map(|u| entry_of(u.action())));
        }
    }
    for link in links(q.author, LinkTypes::AgentToComments)? {
        let Some(hash) = link.target.into_action_hash() else {
            continue;
        };
        let Some(record) = live(hash)? else {
            continue;
        };
        let about = decode::<CommentNote>(&record)?;
        if about.is_some_and(|n| n.message == q.item) {
            out.extend(entry_of(record.action()));
        }
    }
    Ok(out)
}

fn entry_of(action: &Action) -> Option<EntryHash> {
    action.entry_hash().cloned()
}
