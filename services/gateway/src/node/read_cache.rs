//! A short cache in front of guest reads of the commons (ADR 0157). Holding bodies and an
//! asset management project's inventory, funds and requests take seconds to read (each one
//! gathers many records), and they are the same for every reader. A fresh answer is served for
//! `FRESH`; an older one, up to `STALE`, is served at once while one refresh runs behind it.

use std::collections::HashMap;
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

const FRESH: Duration = Duration::from_secs(20);
const STALE: Duration = Duration::from_hours(6);
const MAX_ENTRIES: usize = 2_000;

/// Which guest reads are cached: public by design and slow (ADR 0136).
pub fn cacheable(zome: &str) -> bool {
    matches!(zome, "assets" | "holding")
}

#[derive(Debug)]
struct Entry {
    at: Instant,
    bytes: Vec<u8>,
    refreshing: bool,
}

/// What the cache says about a read.
#[derive(Debug, PartialEq, Eq)]
pub enum Hit {
    /// Fresh: serve it.
    Fresh(Vec<u8>),
    /// Old: serve it, and the caller refreshes it (only one caller is told to).
    Stale { bytes: Vec<u8>, refresh: bool },
    /// Nothing usable: read it now.
    Miss,
}

#[derive(Clone, Debug, Default)]
pub struct ReadCache {
    entries: Arc<Mutex<HashMap<String, Entry>>>,
}

impl ReadCache {
    pub fn get(&self, key: &str) -> Hit {
        self.get_at(key, Instant::now())
    }

    fn get_at(&self, key: &str, now: Instant) -> Hit {
        let mut entries = self
            .entries
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner);
        let Some(e) = entries.get_mut(key) else {
            return Hit::Miss;
        };
        let age = now.saturating_duration_since(e.at);
        if age < FRESH {
            return Hit::Fresh(e.bytes.clone());
        }
        if age >= STALE {
            entries.remove(key);
            return Hit::Miss;
        }
        let refresh = !e.refreshing;
        e.refreshing = true;
        Hit::Stale {
            bytes: e.bytes.clone(),
            refresh,
        }
    }

    pub fn put(&self, key: String, bytes: Vec<u8>) {
        self.put_at(key, bytes, Instant::now());
    }

    fn put_at(&self, key: String, bytes: Vec<u8>, now: Instant) {
        let mut entries = self
            .entries
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner);
        if entries.len() >= MAX_ENTRIES && !entries.contains_key(&key) {
            if let Some(oldest) = entries
                .iter()
                .min_by_key(|(_, e)| e.at)
                .map(|(k, _)| k.clone())
            {
                entries.remove(&oldest);
            }
        }
        entries.insert(
            key,
            Entry {
                at: now,
                bytes,
                refreshing: false,
            },
        );
    }

    /// A refresh failed: let the next reader try again.
    pub fn release(&self, key: &str) {
        let mut entries = self
            .entries
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner);
        if let Some(e) = entries.get_mut(key) {
            e.refreshing = false;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn fresh_then_stale_then_gone() {
        let c = ReadCache::default();
        let t = Instant::now();
        assert_eq!(c.get_at("k", t), Hit::Miss);
        c.put_at("k".into(), vec![1], t);
        assert_eq!(
            c.get_at("k", t + Duration::from_secs(5)),
            Hit::Fresh(vec![1])
        );
        let later = t + Duration::from_mins(1);
        assert_eq!(
            c.get_at("k", later),
            Hit::Stale {
                bytes: vec![1],
                refresh: true
            }
        );
        // Only the first stale reader refreshes.
        assert_eq!(
            c.get_at("k", later),
            Hit::Stale {
                bytes: vec![1],
                refresh: false
            }
        );
        c.release("k");
        assert!(matches!(
            c.get_at("k", later),
            Hit::Stale { refresh: true, .. }
        ));
        assert_eq!(c.get_at("k", t + STALE), Hit::Miss);
    }

    #[test]
    fn only_commons_reads() {
        assert!(cacheable("assets"));
        assert!(cacheable("holding"));
        assert!(!cacheable("discussion"));
        assert!(!cacheable("identity"));
    }
}
