//! Social Production patch (ADR 0182): which lists of links in private networks a member answered.
//! What they said is kept here, so such a list can be shown without them.

use holo_hash::DnaHash;
use holochain_types::link::WireLinkKey;
use kitsune2_api::{DynPeerMetaStore, Url};
use std::collections::HashSet;
use std::hash::{DefaultHasher, Hash, Hasher};

/// Lists to remember. Above it they are forgotten, and looked up again.
const MOST: usize = 65_536;
/// Where the store of what is known about peers keeps this: under a peer that doesn't exist.
const NOBODY: &str = "ws://listed.invalid:80/listed";

#[derive(Debug, Default)]
pub(crate) struct Listed {
    lists: HashSet<u64>,
    /// Private networks this node was in when it started.
    from_before: HashSet<DnaHash>,
}

impl Listed {
    /// Whether it is new.
    pub(crate) fn insert(&mut self, key: u64) -> bool {
        if self.lists.len() >= MOST {
            self.lists.clear();
        }
        self.lists.insert(key)
    }

    pub(crate) fn all_of(&mut self, dna_hash: DnaHash) {
        self.from_before.insert(dna_hash);
    }

    pub(crate) fn has_all_of(&self, dna_hash: &DnaHash) -> bool {
        self.from_before.contains(dna_hash)
    }

    pub(crate) fn contains(&self, key: u64) -> bool {
        self.lists.contains(&key)
    }
}

/// Names a list by everything that chooses which links are in it.
pub(crate) fn key(dna_hash: &DnaHash, list: &WireLinkKey) -> u64 {
    let mut hasher = DefaultHasher::new();
    dna_hash.hash(&mut hasher);
    format!("{list:?}").hash(&mut hasher);
    hasher.finish()
}

fn place(key: u64) -> Option<(Url, String)> {
    Some((Url::from_str(NOBODY).ok()?, format!("listed:{key:016x}")))
}

/// Remember it on the disk, beside the links themselves.
pub(crate) async fn keep(store: &DynPeerMetaStore, key: u64) {
    let Some((nobody, name)) = place(key) else {
        return;
    };
    let yes = bytes::Bytes::from_static(b"1");
    if let Err(err) = store.put(nobody, name, yes, None).await {
        tracing::debug!(
            ?err,
            "not remembered: this list is waited for again after a start"
        );
    }
}

/// Whether [`keep`] was told, also before this node started.
pub(crate) async fn kept(store: &DynPeerMetaStore, key: u64) -> bool {
    let Some((nobody, name)) = place(key) else {
        return false;
    };
    matches!(store.get(nobody, name).await, Ok(Some(_)))
}

#[cfg(test)]
mod tests {
    use super::*;
    use holo_hash::EntryHash;
    use holochain_zome_types::prelude::{LinkTag, LinkTypeFilter};

    fn list(base: u8, tag: Option<u8>) -> WireLinkKey {
        WireLinkKey {
            base: EntryHash::from_raw_36(vec![base; 36]).into(),
            type_query: LinkTypeFilter::Dependencies(vec![]),
            tag: tag.map(|t| LinkTag::new(vec![t])),
            after: None,
            before: None,
            author: None,
        }
    }

    #[test]
    fn one_answer_says_nothing_about_another_list_or_network() {
        let (chat, other) = (
            DnaHash::from_raw_36(vec![1; 36]),
            DnaHash::from_raw_36(vec![2; 36]),
        );
        let mut listed = Listed::default();
        assert!(!listed.contains(key(&chat, &list(1, None))));
        assert!(listed.insert(key(&chat, &list(1, None))));
        assert!(!listed.insert(key(&chat, &list(1, None))));
        assert!(listed.contains(key(&chat, &list(1, None))));
        assert!(!listed.contains(key(&chat, &list(2, None))));
        assert!(!listed.contains(key(&chat, &list(1, Some(1)))));
        assert!(!listed.contains(key(&other, &list(1, None))));
        listed.all_of(other.clone());
        assert!(listed.has_all_of(&other) && !listed.has_all_of(&chat));
    }

    #[test]
    fn there_is_a_place_to_keep_it() {
        assert_ne!(place(1).unwrap().1, place(2).unwrap().1);
    }
}
