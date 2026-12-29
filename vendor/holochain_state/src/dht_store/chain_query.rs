//! Social Production (ADR 0205): what of a source chain a query needs read.
//!
//! Upstream reads the author's whole chain, with every entry, for each `query` a zome makes, and
//! filters it afterwards. Finding one record (which most calls do, to learn who is calling) then
//! costs as much as everything the person ever did, on every call.

use holochain_types::prelude::Action;
use holochain_zome_types::prelude::{ActionType, ChainQueryFilter, ChainQueryFilterRange};

/// The kinds of action that can answer `query`; `None` when all of the chain has to be read.
pub(super) fn kinds_asked(query: &ChainQueryFilter) -> Option<Vec<ActionType>> {
    // A range between hashes follows the chain from one action to the next.
    if !matches!(
        query.sequence_range,
        ChainQueryFilterRange::Unbounded | ChainQueryFilterRange::ActionSeqRange(..)
    ) {
        return None;
    }
    let by_entry = query.entry_type.is_some() || query.entry_hashes.is_some();
    let holds_entry = |kind: &ActionType| matches!(kind, ActionType::Create | ActionType::Update);
    match &query.action_type {
        Some(kinds) => Some(
            kinds
                .iter()
                .copied()
                .filter(|kind| !by_entry || holds_entry(kind))
                .collect(),
        ),
        None => by_entry.then(|| vec![ActionType::Create, ActionType::Update]),
    }
}

/// Whether `query` asks for the entry of `action`, so that no other is read. The filter that
/// decides runs later (`ChainQueryFilter::filter_records`).
pub(super) fn entry_asked(query: &ChainQueryFilter, action: &Action) -> bool {
    let kind = query
        .entry_type
        .as_ref()
        .is_none_or(|kinds| action.entry_type().is_some_and(|kind| kinds.contains(kind)));
    let hash = query.entry_hashes.as_ref().is_none_or(|hashes| {
        action
            .data
            .entry_hash()
            .is_some_and(|hash| hashes.contains(hash))
    });
    kind && hash
}

#[cfg(test)]
mod tests {
    use super::*;
    use holo_hash::{ActionHash, EntryHash};

    #[test]
    fn reads_only_the_kinds_asked_for() {
        let links = ChainQueryFilter::new().action_type(ActionType::CreateLink);
        assert_eq!(kinds_asked(&links), Some(vec![ActionType::CreateLink]));
        let written =
            ChainQueryFilter::new().entry_hashes([EntryHash::from_raw_36(vec![1; 36])].into());
        assert_eq!(
            kinds_asked(&written),
            Some(vec![ActionType::Create, ActionType::Update])
        );
        // Something that holds no entry can't have the entry asked for.
        assert_eq!(
            kinds_asked(&written.action_type(ActionType::CreateLink)),
            Some(vec![])
        );
    }

    #[test]
    fn reads_the_whole_chain_when_it_is_asked_for_or_followed() {
        assert_eq!(kinds_asked(&ChainQueryFilter::new()), None);
        let from =
            ChainQueryFilterRange::ActionHashTerminated(ActionHash::from_raw_36(vec![1; 36]), 2);
        let followed = ChainQueryFilter::new()
            .action_type(ActionType::CreateLink)
            .sequence_range(from);
        assert_eq!(kinds_asked(&followed), None);
    }
}
