//! When each step of a start was reached, in the app's log: what a slow start waited for.

use std::sync::LazyLock;
use std::time::Instant;

static STARTED: LazyLock<Instant> = LazyLock::new(Instant::now);

/// The app begins.
pub fn begin() {
    LazyLock::force(&STARTED);
}

pub fn reached(step: &str) {
    log::info!("start: {step} after {:.2?}", STARTED.elapsed());
}
