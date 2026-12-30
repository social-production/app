//! The relay itself, desktop only (ADR 0150). Once the group has voted this desktop in
//! and its operator was given the app's push keys, it wakes people's closed apps the way the
//! seed does: its archivist hears devices registering and sealed notices as signals, and the
//! shared `push` crate saves the tokens and forwards each sealed copy.
//!
//! The keys live in `push-relay.json` in the app's data folder, never on the network. Without
//! the file this desktop is no relay (applying, from the Network page, is a separate step).

use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};

use archive::Calls;
use holochain::prelude::{CellId, Signal};
use push::relay::{ApnsKey, FcmAccount, Heard, Relay};
use serde::Deserialize;
use tokio::sync::broadcast::error::RecvError;

use crate::archivist::OnDevice;

/// It hears and forwards now: what this desktop says of itself (`call_relay_host.rs`).
pub static WAKING: AtomicBool = AtomicBool::new(false);

/// Setting up as a relay and saying what it does (`call_relay_host.rs`) both write to this person's
/// directory chain, and two writes at once make one fail (`HeadMoved`): one after the other.
pub static WRITES: tokio::sync::Mutex<()> = tokio::sync::Mutex::const_new(());

/// What `push-relay.json` holds: the phone keys this relay was given (either may be missing:
/// it still wakes browsers and `UnifiedPush` phones).
#[derive(Clone, Debug, Default, Deserialize)]
pub struct RelayKeys {
    pub fcm: Option<FcmAccount>,
    pub apns: Option<ApnsKey>,
}

/// The keys saved on this desktop, if it is a relay.
#[must_use]
pub fn read_keys(data_dir: &Path) -> Option<RelayKeys> {
    let bytes = std::fs::read(crate::push_relay::keys_path(data_dir)).ok()?;
    serde_json::from_slice(&bytes)
        .inspect_err(|e| log::warn!("push-relay.json: {e}"))
        .ok()
}

/// Hear and forward for as long as the app runs, if this desktop holds relay keys.
pub fn serve(calls: OnDevice, directory: CellId, data_dir: PathBuf) {
    let Some(keys) = read_keys(&data_dir) else {
        return;
    };
    tauri::async_runtime::spawn(async move {
        if let Err(e) = Box::pin(forward(calls, directory, &data_dir, keys)).await {
            log::warn!("push relay stopped: {e:#}");
        }
        WAKING.store(false, Ordering::Relaxed);
    });
}

async fn forward(
    calls: OnDevice,
    directory: CellId,
    data_dir: &Path,
    keys: RelayKeys,
) -> anyhow::Result<()> {
    let url = format!(
        "sqlite://{}?mode=rwc",
        data_dir.join("push-relay.sqlite").display()
    );
    let pool = sqlx::sqlite::SqlitePool::connect(&url).await?;
    let relay = Relay::open(pool, "https://social-production.org", keys.fcm, keys.apns).await?;
    log::info!("push relay for {:?}", relay.platforms());
    let mut signals = calls
        .runtime
        .subscribe_to_app_signals(calls.app_id.clone())
        .await?;
    let one = WRITES.lock().await;
    let _: bool = calls.call(&directory, "relays", "enable_relay", ()).await?;
    let _: bool = calls
        .call(&directory, "notices", "enable_notices", ())
        .await?;
    drop(one);
    WAKING.store(true, Ordering::Relaxed);
    loop {
        match signals.recv().await {
            Ok(Signal::App { signal, .. }) => {
                let Ok(heard) = signal.into_inner().decode::<Heard>() else {
                    continue;
                };
                let now = std::time::SystemTime::now()
                    .duration_since(std::time::UNIX_EPOCH)
                    .map_or(0, |d| d.as_secs());
                if let Err(e) = relay.hear(heard, now).await {
                    log::warn!("push relay: {e:#}");
                }
            }
            Ok(_) => {}
            Err(RecvError::Lagged(missed)) => log::warn!("push relay lagged by {missed}"),
            Err(RecvError::Closed) => return Ok(()),
        }
    }
}
