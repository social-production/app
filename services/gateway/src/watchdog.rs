//! Restart the seed when its conductor is stuck. Under heavy load a cell's first call can get
//! stuck in Holochain's `init()` step; every later call into that cell then fails with "Another
//! zome function has triggered the `init()` callback … longer than 30 seconds", so every log-in
//! fails, and only a restart clears it (seen on a local seed, Dec 2026). When log-ins keep
//! failing that way for `STUCK_FOR` with none succeeding, the process exits with an error and
//! the host restarts it (Railway's `ON_FAILURE` policy); the data on `/data` stays.

use std::sync::atomic::{AtomicI64, Ordering};
use std::time::Duration;

/// Unix seconds of the first stuck failure since the last good log-in; 0 when fine.
static FIRST_STUCK: AtomicI64 = AtomicI64::new(0);
/// Unix seconds of the latest stuck failure.
static LAST_STUCK: AtomicI64 = AtomicI64::new(0);

/// How long log-ins must keep failing, with none succeeding, before a restart.
const STUCK_FOR: i64 = 10 * 60;
/// A failure this recent means it is still happening (not one stray failure long ago).
const STILL_FAILING: i64 = 3 * 60;

/// Whether an error is the conductor's stuck-`init()` failure.
pub fn is_stuck_init(error: &str) -> bool {
    error.contains("triggered the `init()` callback")
}

/// Note a request that failed with the stuck-`init()` error.
pub fn stuck_failure() {
    let now = unix_now();
    let _ = FIRST_STUCK.compare_exchange(0, now, Ordering::AcqRel, Ordering::Acquire);
    LAST_STUCK.store(now, Ordering::Release);
}

/// Note a log-in that worked: the conductor isn't stuck.
pub fn login_ok() {
    FIRST_STUCK.store(0, Ordering::Release);
}

/// Whether to restart at `now`, given the first and latest stuck failures.
fn should_restart(first: i64, last: i64, now: i64) -> bool {
    first > 0 && now - first >= STUCK_FOR && now - last <= STILL_FAILING
}

/// Every minute: exit if log-ins have been failing with a stuck conductor for too long.
pub async fn watch() {
    loop {
        tokio::time::sleep(Duration::from_mins(1)).await;
        let (first, last) = (
            FIRST_STUCK.load(Ordering::Acquire),
            LAST_STUCK.load(Ordering::Acquire),
        );
        if should_restart(first, last, unix_now()) {
            tracing::error!(
                stuck_for_secs = unix_now() - first,
                "log-ins keep failing on a stuck conductor; exiting so the host restarts the seed"
            );
            std::process::exit(1);
        }
    }
}

fn unix_now() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_or(0, |d| i64::try_from(d.as_secs()).unwrap_or(i64::MAX))
}

#[cfg(test)]
mod tests {
    use super::{is_stuck_init, should_restart, STILL_FAILING, STUCK_FOR};

    #[test]
    fn restarts_only_when_failing_long_and_lately() {
        let now = 100_000;
        assert!(!should_restart(0, 0, now), "never failed");
        assert!(
            !should_restart(now - 60, now - 10, now),
            "failing for a minute only"
        );
        assert!(
            should_restart(now - STUCK_FOR, now - 30, now),
            "failing ten minutes, still"
        );
        assert!(
            !should_restart(now - 2 * STUCK_FOR, now - STILL_FAILING - 1, now),
            "one stray failure long ago"
        );
    }

    #[test]
    fn spots_the_stuck_init_error() {
        assert!(is_stuck_init("admin call: InternalError(\"Another zome function has triggered the `init()` callback, which has been blocking this zome call for longer than 30 seconds. Giving up.\")"));
        assert!(!is_stuck_init("No account with this phrase"));
    }
}
