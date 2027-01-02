//! Social Production patch (ADR 0216): how the queues do that everybody in a network shares. A
//! round that takes minutes or keeps failing holds up everyone's news, and nothing showed it.

use holo_hash::DnaHash;
use std::collections::BTreeMap;
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

/// One queue of one network, since the conductor started.
#[derive(Clone, Debug, Default)]
pub struct Figures {
    /// Rounds that ended.
    pub rounds: u64,
    /// Those that failed and were begun again, and how many did so in a row at most.
    pub failed: u64,
    /// The longest row of failed rounds, and the row now.
    pub in_a_row: (u64, u64),
    /// The longest round.
    pub longest: Duration,
    /// When the round that runs now began.
    pub since: Option<Instant>,
    /// What was still waiting after the last round, where the workflow counts it.
    pub waiting: usize,
}

type Queue = (Arc<DnaHash>, String);
static ALL: Mutex<BTreeMap<Queue, Figures>> = Mutex::new(BTreeMap::new());

fn with(dna: &Arc<DnaHash>, name: &str, change: impl FnOnce(&mut Figures)) {
    if let Ok(mut all) = ALL.lock() {
        change(all.entry((dna.clone(), name.to_string())).or_default());
    }
}

pub(crate) fn began(dna: &Arc<DnaHash>, name: &str) {
    with(dna, name, |f| f.since = Some(Instant::now()));
}

pub(crate) fn ended(dna: &Arc<DnaHash>, name: &str, failed: bool) {
    with(dna, name, |f| {
        f.rounds += 1;
        f.failed += u64::from(failed);
        f.in_a_row.1 = if failed { f.in_a_row.1 + 1 } else { 0 };
        f.in_a_row.0 = f.in_a_row.0.max(f.in_a_row.1);
        if let Some(began) = f.since.take() {
            f.longest = f.longest.max(began.elapsed());
        }
    });
}

pub(crate) fn waiting(dna: &Arc<DnaHash>, name: &str, count: usize) {
    with(dna, name, |f| f.waiting = count);
}

/// Every shared queue of the network `dna`.
pub fn of(dna: &DnaHash) -> Vec<(String, Figures)> {
    let Ok(all) = ALL.lock() else {
        return Vec::new();
    };
    all.iter()
        .filter(|((of, _), _)| **of == *dna)
        .map(|((_, name), f)| (name.clone(), f.clone()))
        .collect()
}
