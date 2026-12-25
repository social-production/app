//! Social Production patch (ADR 0182): which lists of links in private networks a member answered
//! since this node started. What they said is kept here, so such a list can be shown without them.

use holo_hash::DnaHash;
use holochain_types::link::WireLinkKey;
use std::collections::HashSet;
use std::hash::{DefaultHasher, Hash, Hasher};

/// Lists to remember. Above it they are forgotten, and waited for once more.
const MOST: usize = 65_536;

#[derive(Debug, Default)]
pub(crate) struct Listed(HashSet<u64>);

impl Listed {
    pub(crate) fn insert(&mut self, dna_hash: &DnaHash, list: &WireLinkKey) {
        if self.0.len() >= MOST {
            self.0.clear();
        }
        self.0.insert(key(dna_hash, list));
    }

    pub(crate) fn contains(&self, dna_hash: &DnaHash, list: &WireLinkKey) -> bool {
        self.0.contains(&key(dna_hash, list))
    }
}

/// Everything that chooses which links are in the list.
fn key(dna_hash: &DnaHash, list: &WireLinkKey) -> u64 {
    let mut hasher = DefaultHasher::new();
    dna_hash.hash(&mut hasher);
    format!("{list:?}").hash(&mut hasher);
    hasher.finish()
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
        assert!(!listed.contains(&chat, &list(1, None)));
        listed.insert(&chat, &list(1, None));
        assert!(listed.contains(&chat, &list(1, None)));
        assert!(!listed.contains(&chat, &list(2, None)));
        assert!(!listed.contains(&chat, &list(1, Some(1))));
        assert!(!listed.contains(&other, &list(1, None)));
    }
}
