//! What stays on the old network at a reset: child abuse material a moderator removed (ADR 0184).
//! The record of the removal says what it was about and which entries hold it, copies on listings
//! and notes included; whoever carries the network leaves those out.

use std::collections::BTreeSet;

use holochain_types::prelude::*;
use serde::{Deserialize, Serialize};

use crate::{Calls, Scoped};

/// The parts of the directory's `TakedownView` read here.
#[derive(Deserialize, Debug)]
struct Takedown {
    space: ActionHash,
    item: ActionHash,
    listing: Option<ActionHash>,
    put_back: Option<serde::de::IgnoredAny>,
}

#[derive(Deserialize, Debug)]
struct Behind {
    entries: Vec<EntryHash>,
    author: AgentPubKey,
}

#[derive(Serialize, Debug)]
struct Copies {
    item: ActionHash,
    listing: Option<ActionHash>,
    author: AgentPubKey,
}

/// The entries of everything removed in the old network, by its `directory` and `commons`. A network
/// from before moderators could remove anything has none.
///
/// # Errors
/// When a removal can't be looked into: then nothing may be carried, or it could be this.
pub async fn left_behind(
    from: &impl Calls,
    directory: &CellId,
    commons: &CellId,
) -> anyhow::Result<BTreeSet<EntryHash>> {
    let removed: anyhow::Result<Vec<Takedown>> =
        from.call(directory, "identity", "takedowns", ()).await;
    let removed = match removed {
        Ok(removed) => removed,
        Err(e) if format!("{e:#}").contains("FnNotExists") => return Ok(BTreeSet::new()),
        Err(e) => return Err(e),
    };
    let mut out = BTreeSet::new();
    for t in removed.into_iter().filter(|t| t.put_back.is_none()) {
        let at = Scoped {
            space: t.space,
            input: t.item.clone(),
        };
        let behind: Behind = from
            .call(commons, "discussion", "behind_removed", at)
            .await?;
        let copies = Copies {
            item: t.item,
            listing: t.listing,
            author: behind.author,
        };
        let copies: Vec<EntryHash> = from
            .call(directory, "identity", "takedown_copies", copies)
            .await?;
        out.extend(behind.entries);
        out.extend(copies);
    }
    Ok(out)
}
