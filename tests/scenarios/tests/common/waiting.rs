//! Waiting for something another device has to do first.

use std::time::{Duration, Instant};

/// Ask `question` every second until it says yes; how long that took, or `None` after `limit`.
pub async fn until<F, Fut>(limit: Duration, question: F) -> Option<Duration>
where
    F: Fn() -> Fut,
    Fut: std::future::Future<Output = Result<bool, String>>,
{
    let started = Instant::now();
    while started.elapsed() < limit {
        let left = limit.saturating_sub(started.elapsed());
        if matches!(tokio::time::timeout(left, question()).await, Ok(Ok(true))) {
            return Some(started.elapsed());
        }
        tokio::time::sleep(Duration::from_secs(1)).await;
    }
    None
}
