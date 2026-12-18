//! Moving a person's own records into a new network (ADR 0131, amendment of 2 Dec).
//!
//! Every Holochain hash is 39 bytes: a 3-byte type prefix, 32 bytes of hash, 4 bytes of
//! location. In `MessagePack` an entry holds one as a fixed-length `bin`, and link tags hold raw
//! bytes, so an old hash can be swapped for its new one **in place**, without decoding the
//! entry's type: the bytes keep their length and the encoding stays valid.
//!
//! Agent keys stay the same across networks, so they are never swapped. Action and DNA hashes
//! change; one that has no new hash yet is reported as waiting, so the caller can look it up
//! (another person's `Migrated` link) or leave the record for a later start. Entry hashes are
//! swapped when known and otherwise kept (see `Kind::changes`).
//!
//! Hashes written as text (`u` + base64url, see `text`) are swapped the same way.

use std::collections::HashMap;

pub const HASH_LEN: usize = 39;

/// What a 39-byte hash names, from its prefix.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Kind {
    Agent,
    Entry,
    Action,
    Dna,
    External,
}

impl Kind {
    /// The kind a hash at the start of `bytes` has, if `bytes` starts with a hash prefix.
    #[must_use]
    pub fn of(bytes: &[u8]) -> Option<Self> {
        match bytes {
            [0x84, 0x20, 0x24, ..] => Some(Self::Agent),
            [0x84, 0x21, 0x24, ..] => Some(Self::Entry),
            [0x84, 0x29, 0x24, ..] => Some(Self::Action),
            [0x84, 0x2d, 0x24, ..] => Some(Self::Dna),
            [0x84, 0x2f, 0x24, ..] => Some(Self::External),
            _ => None,
        }
    }

    /// Whether a hash of this kind must be known before a record pointing at it can move.
    /// Action and DNA hashes always differ in a new network. Entry hashes are content hashes:
    /// an entry that comes across unchanged (a link anchor's path, most entries) keeps its
    /// hash, so an unknown one is left as it is; one whose content had hashes swapped is in
    /// the mapping and swapped too.
    #[must_use]
    pub const fn changes(self) -> bool {
        matches!(self, Self::Action | Self::Dna)
    }
}

/// Old hash → new hash, for everything migrated so far (own records and resolved others).
#[derive(Clone, Debug, Default)]
pub struct HashMapping {
    map: HashMap<Vec<u8>, Vec<u8>>,
}

/// An entry or tag with its hashes swapped, and the old hashes it still points at.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Swapped {
    pub bytes: Vec<u8>,
    pub waiting: Vec<Vec<u8>>,
}

impl HashMapping {
    #[must_use]
    pub fn new() -> Self {
        Self::default()
    }

    /// Record that `old` is `new` in the new network. Both must be hashes of the same kind;
    /// anything else is ignored (and reported as `false`).
    pub fn insert(&mut self, old: &[u8], new: &[u8]) -> bool {
        let same = old.len() == HASH_LEN
            && new.len() == HASH_LEN
            && Kind::of(old).is_some()
            && Kind::of(old) == Kind::of(new);
        if same {
            self.map.insert(old.to_vec(), new.to_vec());
        }
        same
    }

    #[must_use]
    pub fn get(&self, old: &[u8]) -> Option<&[u8]> {
        self.map.get(old).map(Vec::as_slice)
    }

    #[must_use]
    pub fn len(&self) -> usize {
        self.map.len()
    }

    #[must_use]
    pub fn is_empty(&self) -> bool {
        self.map.is_empty()
    }

    /// Swap every known old hash in `bytes` for its new one. Hashes that change in a new
    /// network but aren't known yet are listed in `waiting` (each once, in order).
    #[must_use]
    pub fn swap(&self, bytes: &[u8]) -> Swapped {
        let mut out = bytes.to_vec();
        let mut waiting: Vec<Vec<u8>> = Vec::new();
        let mut at = 0;
        while at + HASH_LEN <= out.len() {
            let Some((old, len)) = hash_at(&out[at..]) else {
                at += 1;
                continue;
            };
            if let Some(new) = self.map.get(&old) {
                let new = if len == HASH_LEN {
                    new.clone()
                } else {
                    text::encode(new)
                };
                out[at..at + len].copy_from_slice(&new);
            } else if Kind::of(&old).is_some_and(Kind::changes) && !waiting.contains(&old) {
                waiting.push(old);
            }
            at += len;
        }
        Swapped {
            bytes: out,
            waiting,
        }
    }
}

/// Whether `new` is `old` with only hashes swapped, as `HashMapping::swap` would do it (ADR 0131
/// amendment): the same length, the same bytes outside hashes, and each hash of a kind that
/// can change (action, DNA, entry) replaced only by one of the same kind. Agent keys and
/// external hashes must match exactly, so a migrated record can't name someone else.
#[must_use]
pub fn same_but_hashes(old: &[u8], new: &[u8]) -> bool {
    if old.len() != new.len() {
        return false;
    }
    let mut at = 0;
    while at < old.len() {
        if let Some((a, len)) = hash_at(&old[at..]) {
            let b = hash_at(&new[at..])
                .filter(|(_, l)| *l == len)
                .map(|(b, _)| b);
            let kind = Kind::of(&a);
            let swappable = matches!(kind, Some(Kind::Action | Kind::Dna | Kind::Entry));
            let fine = match b {
                Some(b) => a == b || (swappable && Kind::of(&b) == kind),
                None => false,
            };
            if !fine {
                return false;
            }
            at += len;
            continue;
        }
        if old[at] != new[at] {
            return false;
        }
        at += 1;
    }
    true
}

/// Hashes `bytes` points at that change in a new network (each once, in order).
#[must_use]
pub fn references(bytes: &[u8]) -> Vec<Vec<u8>> {
    HashMapping::new().swap(bytes).waiting
}

/// The hash starting `bytes` (as 39 bytes) and how many bytes it takes there: 39 for a binary
/// hash, `text::TEXT_LEN` for one written as text.
fn hash_at(bytes: &[u8]) -> Option<(Vec<u8>, usize)> {
    if let Some(raw) = bytes.get(..HASH_LEN).filter(|w| Kind::of(w).is_some()) {
        return Some((raw.to_vec(), HASH_LEN));
    }
    text::decode(bytes).map(|h| (h, text::TEXT_LEN))
}

pub mod text;

#[cfg(test)]
mod tests;
