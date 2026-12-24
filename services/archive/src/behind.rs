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

/// What stays: entries, and the records nothing should wait for as they never come.
#[derive(Debug, Default)]
pub struct Left {
    pub entries: BTreeSet<EntryHash>,
    pub records: BTreeSet<ActionHash>,
}

impl Left {
    /// Whether `record` was refused, with `error`, because something it needs stays: it names that,
    /// or the rules looked for it.
    pub(crate) fn missed_by(&self, error: &str, record: Option<&Record>) -> bool {
        let bytes = record.and_then(|r| encode(r).ok()).unwrap_or_default();
        self.records.iter().any(|hash| {
            let raw = hash.get_raw_39();
            error.contains(&hash.to_string()) || bytes.windows(raw.len()).any(|part| part == raw)
        })
    }
}

/// Everything removed in the old network, by its `directory` and `commons`. A network
/// from before moderators could remove anything has none.
///
/// # Errors
/// When a removal can't be looked into: then nothing may be carried, or it could be this.
pub async fn left_behind(
    from: &impl Calls,
    directory: &CellId,
    commons: &CellId,
) -> anyhow::Result<Left> {
    let removed: anyhow::Result<Vec<Takedown>> =
        from.call(directory, "identity", "takedowns", ()).await;
    let removed = match removed {
        Ok(removed) => removed,
        Err(e) if no_such_function(&format!("{e:#}")) => return Ok(Left::default()),
        Err(e) => return Err(e),
    };
    let mut out = Left::default();
    for t in removed.into_iter().filter(|t| t.put_back.is_none()) {
        out.records.insert(t.item.clone());
        out.records.extend(t.listing.clone());
        let at = Scoped {
            space: t.space,
            input: t.item.clone(),
        };
        let behind: anyhow::Result<Behind> =
            from.call(commons, "discussion", "behind_removed", at).await;
        let behind = match behind {
            Ok(behind) => behind,
            // Left behind by an earlier reset already.
            Err(e) if format!("{e:#}").contains("That isn't removed.") => continue,
            Err(e) => return Err(e),
        };
        let copies = Copies {
            item: t.item,
            listing: t.listing,
            author: behind.author,
        };
        let copies: Vec<EntryHash> = from
            .call(directory, "identity", "takedown_copies", copies)
            .await?;
        out.entries.extend(behind.entries);
        out.entries.extend(copies);
    }
    Ok(out)
}

/// As a conductor says it to this process, and to an app over its connection.
fn no_such_function(error: &str) -> bool {
    error.contains("FnNotExists") || error.contains("zome function that doesn't exist")
}

#[cfg(test)]
mod tests {
    use super::no_such_function;

    #[test]
    fn only_a_missing_function_means_that_nothing_was_removed() {
        assert!(no_such_function(
            "identity/takedowns: Error(InternalError(\"Attempted to call a zome function that \
             doesn't exist: Zome: identity Fn takedowns\"))"
        ));
        assert!(!no_such_function("identity/takedowns: database is locked"));
    }
}
