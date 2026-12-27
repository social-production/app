//! Moving a person's own records into a new network (ADR 0131, amendment of 2 Dec).
//!
//! Every Holochain hash is 39 bytes: a 3-byte type prefix, 32 bytes of hash, 4 bytes of
//! location. In `MessagePack` an entry holds one as a fixed-length `bin`, and link tags hold raw
//! bytes, so an old hash can be swapped for its new one **in place**, without decoding the
//! entry's type: the bytes keep their length and the encoding stays valid.
//!
//! Only action hashes change. One that has no new hash yet is reported as waiting, so the caller
//! can look it up (another person's `Migrated` link) or leave the record for a later start. Agent
//! keys are the same everywhere, and entry hashes are hashes of content that doesn't change:
//! nothing points at an entry that holds action hashes by its entry hash (ADR 0188).
//!
//! Hashes written as text (`u` + base64url, see `text`) are swapped the same way.
//!
//! Three bytes are no proof of a hash: a photo's bytes hold a hash's prefix by chance every few
//! dozen files, and would then wait for ever for a record that never was. The last four bytes of a
//! hash are made from the 32 before them, so those are checked too.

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
    /// The kind of the hash at the start of `bytes`, if a whole hash starts there.
    #[must_use]
    pub fn of(bytes: &[u8]) -> Option<Self> {
        let kind = Self::prefix(bytes)?;
        let hash = bytes.get(3..HASH_LEN)?;
        (hash[32..] == location(&hash[..32])).then_some(kind)
    }

    const fn prefix(bytes: &[u8]) -> Option<Self> {
        match bytes {
            [0x84, 0x20, 0x24, ..] => Some(Self::Agent),
            [0x84, 0x21, 0x24, ..] => Some(Self::Entry),
            [0x84, 0x29, 0x24, ..] => Some(Self::Action),
            [0x84, 0x2d, 0x24, ..] => Some(Self::Dna),
            [0x84, 0x2f, 0x24, ..] => Some(Self::External),
            _ => None,
        }
    }

    /// Whether a hash of this kind is another one in a new network.
    #[must_use]
    pub const fn changes(self) -> bool {
        matches!(self, Self::Action)
    }
}

/// The last four bytes of a hash, as Holochain makes them from the 32 before (`holo_hash`).
fn location(core: &[u8]) -> [u8; 4] {
    let hash = blake2b_simd::Params::new().hash_length(16).hash(core);
    let mut out = [0; 4];
    for four in hash.as_bytes().chunks(4) {
        for (o, b) in out.iter_mut().zip(four) {
            *o ^= b;
        }
    }
    out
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
    /// Unknown hashes that are only written as text: people paste links to things that are gone.
    pub waiting_text: Vec<Vec<u8>>,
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
    /// network but aren't known yet are listed as waiting (each once, in order).
    #[must_use]
    pub fn swap(&self, bytes: &[u8]) -> Swapped {
        let mut out = bytes.to_vec();
        let (mut waiting, mut waiting_text) = (Vec::new(), Vec::new());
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
            } else if Kind::of(&old).is_some_and(Kind::changes) {
                let list = if len == HASH_LEN {
                    &mut waiting
                } else {
                    &mut waiting_text
                };
                if !list.contains(&old) {
                    list.push(old);
                }
            }
            at += len;
        }
        Swapped {
            bytes: out,
            waiting,
            waiting_text,
        }
    }
}

/// One hash that is another in the new network.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Swap {
    pub old: Vec<u8>,
    pub new: Vec<u8>,
    /// Written as text (`text`), not as its 39 bytes.
    pub text: bool,
}

/// The hashes swapped between `old` and `new`, if swapping is all that differs, as
/// [`HashMapping::swap`] would do it (ADR 0131 amendment): the same length, the same bytes outside
/// hashes, and only an action hash replaced, by another. Everything else must match exactly, so a
/// migrated record can't name someone else.
#[must_use]
pub fn swaps(old: &[u8], new: &[u8]) -> Option<Vec<Swap>> {
    let mut out = Vec::new();
    if old == new {
        return Some(out);
    }
    if old.len() != new.len() {
        return None;
    }
    let mut at = 0;
    while at < old.len() {
        let Some((a, len)) = hash_at(&old[at..]) else {
            if old[at] != new[at] {
                return None;
            }
            at += 1;
            continue;
        };
        if old[at..at + len] != new[at..at + len] {
            let (b, _) = hash_at(&new[at..]).filter(|(_, l)| *l == len)?;
            if !Kind::of(&a).is_some_and(Kind::changes) || Kind::of(&a) != Kind::of(&b) {
                return None;
            }
            out.push(Swap {
                old: a,
                new: b,
                text: len != HASH_LEN,
            });
        }
        at += len;
    }
    Some(out)
}

/// Whether `new` is `old` with only hashes swapped ([`swaps`]).
#[must_use]
pub fn same_but_hashes(old: &[u8], new: &[u8]) -> bool {
    swaps(old, new).is_some()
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
