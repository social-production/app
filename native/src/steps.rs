//! The steps of a start: when each was reached, in the app's log (what a slow start waited for),
//! and the wait for the node, which starts beside the page.

use std::sync::{LazyLock, OnceLock};
use std::time::{Duration, Instant};

use tauri::AppHandle;
use tauri_plugin_hc::{Error, HolochainExt, Runtime};

static STARTED: LazyLock<Instant> = LazyLock::new(Instant::now);
/// Why the node didn't start. The plugin itself doesn't know when Android's engine started it.
static FAILED: OnceLock<String> = OnceLock::new();

const LOOK_AGAIN: Duration = Duration::from_millis(20);

/// The app begins.
pub fn begin() {
    LazyLock::force(&STARTED);
}

pub fn reached(step: &str) {
    log::info!("start: {step} after {:.2?}", STARTED.elapsed());
}

pub fn failed(why: &str) {
    let _ = FAILED.set(why.to_string()); // the first is the cause
}

/// The node, once it runs: the page is often there first. A node that can't start says why.
pub async fn node<T>(look: impl Fn() -> Result<T, Error>) -> Result<T, String> {
    loop {
        match look() {
            Err(Error::NotReady) => {}
            answer => return answer.map_err(|e| e.to_string()),
        }
        if let Some(why) = FAILED.get() {
            return Err(why.clone());
        }
        tokio::time::sleep(LOOK_AGAIN).await;
    }
}

/// The running node, for what a person can ask of the page before it is there.
pub async fn running(app: &AppHandle) -> Result<Runtime, String> {
    node(|| app.holochain()?.try_runtime()).await
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::atomic::{AtomicU8, Ordering};

    #[tokio::test]
    async fn the_page_waits_for_the_node_and_hears_why_it_cannot_start() {
        let looks = AtomicU8::new(0);
        let started = node(|| match looks.fetch_add(1, Ordering::Relaxed) {
            0..3 => Err(Error::NotReady),
            _ => Ok("runs"),
        });
        assert_eq!(started.await, Ok("runs"));
        let refused = node::<()>(|| Err(Error::SetupFailed("no room".into())));
        assert!(refused.await.expect_err("refused").contains("no room"));
        failed("the keystore is locked");
        let engine = node::<()>(|| Err(Error::NotReady));
        assert_eq!(engine.await, Err("the keystore is locked".to_string()));
    }
}
