//! Pure rules for a phone that helps the network while it charges (ADR 0183): how big the copy it
//! keeps for others is, and when it may go on.

use serde::{Deserialize, Serialize};

pub const GB: u64 = 1024 * 1024 * 1024;

/// It stops this far below the limit: what it asked for just before may still arrive, and the
/// database writes some of it twice for a while.
pub const MARGIN: u64 = 128 * 1024 * 1024;

/// It never takes the phone's last space, whatever the limit.
pub const KEEP_FREE: u64 = GB;

/// Whether the phone may help now.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Verdict {
    Help,
    /// The copy reached the limit.
    Full,
    /// The phone itself is running out of space.
    LowSpace,
}

#[must_use]
pub fn judge(copy: u64, limit: u64, free: u64) -> Verdict {
    if copy.saturating_add(MARGIN) >= limit {
        Verdict::Full
    } else if free < KEEP_FREE {
        Verdict::LowSpace
    } else {
        Verdict::Help
    }
}

/// How much space the copy takes, measured and not estimated: what the public networks' databases
/// grew by while the phone helped. While it doesn't help it stores nothing for others, so growth
/// then is the person's own. What they write or open while it helps counts as the copy's.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct Ledger {
    /// The databases that were measured, by network.
    #[serde(default)]
    pub networks: Vec<String>,
    /// The copy when the phone last stopped helping.
    #[serde(default)]
    copy: u64,
    /// While it helps: how big the databases were when it started.
    #[serde(default)]
    since: Option<u64>,
    /// The person asked to remove the copy, and that isn't finished: the app was closed half-way.
    #[serde(default)]
    pub removing: bool,
}

impl Ledger {
    /// It starts to help in `networks`, whose databases are `size` now.
    pub fn begin(&mut self, networks: &[String], size: u64) {
        self.networks = networks.to_vec();
        self.since = Some(size);
    }

    #[must_use]
    pub fn helping(&self) -> bool {
        self.since.is_some()
    }

    /// The copy's size, with the databases at `size` now.
    #[must_use]
    pub fn copy(&self, size: u64) -> u64 {
        match self.since {
            Some(since) => (self.copy + size).saturating_sub(since),
            None => self.copy,
        }
    }

    /// It stopped, with the databases at `size`. Also for a phone that was switched off while it
    /// helped, before anything else is written.
    pub fn end(&mut self, size: u64) {
        self.copy = self.copy(size);
        self.since = None;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn stops_before_the_limit_and_before_the_phone_is_full() {
        let limit = 2 * GB;
        assert_eq!(judge(0, limit, 5 * GB), Verdict::Help);
        assert_eq!(judge(limit - MARGIN - 1, limit, 5 * GB), Verdict::Help);
        assert_eq!(judge(limit - MARGIN, limit, 5 * GB), Verdict::Full);
        assert_eq!(judge(u64::MAX, limit, 5 * GB), Verdict::Full);
        assert_eq!(judge(0, limit, KEEP_FREE - 1), Verdict::LowSpace);
    }

    #[test]
    fn only_growth_while_helping_is_the_copy() {
        let mut ledger = Ledger::default();
        ledger.begin(&["a".into()], 100);
        assert_eq!(ledger.copy(100), 0);
        assert_eq!(ledger.copy(250), 150);
        ledger.end(300);
        // The person writes 50 of their own meanwhile.
        assert_eq!(ledger.copy(350), 200);
        ledger.begin(&["a".into()], 350);
        assert_eq!(ledger.copy(360), 210);
        assert!(ledger.helping());
    }

    #[test]
    fn a_database_that_shrinks_never_makes_it_negative() {
        let mut ledger = Ledger::default();
        ledger.begin(&[], 100);
        assert_eq!(ledger.copy(40), 0);
        ledger.end(40);
        assert_eq!(ledger.copy(40), 0);
    }
}
