//! "Help the network while charging" (ADR 0183), Android only. Android decides when a phone may
//! help and calls `tick` every few seconds meanwhile, then `rest`; both also work without the app's
//! window. The person's choices (on or off, how much) are Android's to keep, because it schedules
//! the work. How much space the copy takes is measured here (`sp_charging::Ledger`).
#![cfg_attr(not(target_os = "android"), allow(dead_code))]

use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Mutex, PoisonError};
use std::time::{Duration, Instant};

use sp_charging::{judge, Ledger, Verdict, GB};
use tauri::{AppHandle, Manager};
use tauri_plugin_hc::Runtime;

use crate::account::text;
use crate::engine::{self, ENGINE};
use crate::nodes::{code_bytes, folder_bytes};

door::open_door!(crate::charging::tick, crate::charging::rest);

static HELPING: AtomicBool = AtomicBool::new(false);
/// When the copy was last removed. The job may not have heard yet that helping is off, and would
/// start a new copy at once.
static REMOVED: Mutex<Option<Instant>> = Mutex::new(None);
const AFTER_REMOVING: Duration = Duration::from_secs(15);

/// How long going back may take before the phone lets go anyway.
const GO_BACK: Duration = Duration::from_secs(10);

const FILE: &str = "charging.json";

fn read(dir: &Path) -> Ledger {
    let bytes = std::fs::read(dir.join(FILE)).unwrap_or_default();
    serde_json::from_slice(&bytes).unwrap_or_default()
}

fn write(dir: &Path, ledger: &Ledger) -> Result<(), String> {
    let json = serde_json::to_vec(ledger).map_err(text)?;
    let new = dir.join("charging.json.new");
    std::fs::write(&new, json).map_err(text)?;
    std::fs::rename(new, dir.join(FILE)).map_err(text)
}

fn size(dir: &Path, ledger: &Ledger) -> u64 {
    archive::network_bytes(dir, &ledger.networks)
}

/// Before the device's node starts: a phone that was switched off while it helped didn't get to
/// write down how much it had copied.
pub fn settle(dir: &Path) {
    let mut ledger = read(dir);
    if ledger.helping() {
        ledger.end(size(dir, &ledger));
        if let Err(e) = write(dir, &ledger) {
            log::warn!("the copy's size isn't written down: {e}");
        }
    }
}

fn holochain_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(text)?;
    Ok(dir.join("holochain"))
}

/// Android says the phone charges on Wi-Fi: help, or go on helping. Says how it is going:
/// `helping`, `full`, `low` (on space), `starting`, `nothing` (no account here) or `failed`.
pub fn tick(data_dir: &Path, limit: u64, free: u64) -> &'static str {
    let dir = data_dir.join("holochain");
    if !dir.exists() {
        return "nothing";
    }
    let ledger = read(&dir);
    match judge(ledger.copy(size(&dir, &ledger)), limit, free) {
        // Nothing starts only to find that there is no room.
        Verdict::Help => {}
        no => return tauri::async_runtime::block_on(refuse(&dir, no)),
    }
    match engine::running_or_start(&dir) {
        Ok(true) => {}
        Ok(false) => return "starting",
        Err(e) => {
            log::warn!("helping while charging: {e}");
            return "failed";
        }
    }
    match tauri::async_runtime::block_on(Box::pin(help(&dir))) {
        Ok(word) => word,
        Err(e) => {
            log::warn!("helping while charging: {e}");
            "failed"
        }
    }
}

async fn refuse(dir: &Path, why: Verdict) -> &'static str {
    let engine = ENGINE.lock().await;
    if let Some(runtime) = &engine.runtime {
        stop_helping(dir, runtime).await;
    }
    word(why)
}

const fn word(verdict: Verdict) -> &'static str {
    match verdict {
        Verdict::Help => "helping",
        Verdict::Full => "full",
        Verdict::LowSpace => "low",
    }
}

async fn help(dir: &Path) -> Result<&'static str, String> {
    let engine = ENGINE.lock().await;
    let Some(runtime) = &engine.runtime else {
        return Ok("starting");
    };
    if runtime.list_apps().await.map_err(text)?.is_empty() {
        return Ok("nothing");
    }
    let now = runtime.public_networks().await.map_err(text)?;
    let removed = *REMOVED.lock().unwrap_or_else(PoisonError::into_inner);
    if removed.is_some_and(|at| at.elapsed() < AFTER_REMOVING) {
        return Ok("starting");
    }
    // An account that is still being opened comes first (ADR 0187).
    if now.is_empty() || dir.join("opening").exists() {
        return Ok("starting");
    }
    Box::pin(finish_removing(dir, runtime)).await?;
    runtime.help_network(true).await.map_err(text)?;
    let mut ledger = read(dir);
    if !ledger.helping() {
        let mut networks = ledger.networks.clone();
        networks.extend(now.iter().map(ToString::to_string));
        networks.sort();
        networks.dedup();
        ledger.begin(&networks, archive::network_bytes(dir, &networks));
        write(dir, &ledger)?;
    }
    HELPING.store(true, Ordering::SeqCst);
    let whole = runtime.holds_everything().await.unwrap_or(false);
    Ok(if whole {
        "helping, all of it"
    } else {
        "helping"
    })
}

/// Say that this phone keeps only its owner's things again, and write down what it copied.
async fn stop_helping(dir: &Path, runtime: &Runtime) {
    match tokio::time::timeout(GO_BACK, runtime.help_network(false)).await {
        Ok(Ok(())) => {}
        Ok(Err(e)) => log::warn!("going back to the owner's things: {e}"),
        Err(_) => log::warn!("going back to the owner's things took too long"),
    }
    settle(dir);
    HELPING.store(false, Ordering::SeqCst);
}

/// The charger or the Wi-Fi is gone, or Android wants its time back. Without the app's window
/// nothing else needs the node, so it says goodbye and closes.
pub fn rest(data_dir: &Path) {
    let dir = data_dir.join("holochain");
    tauri::async_runtime::block_on(async {
        let mut engine = ENGINE.lock().await;
        if let Some(runtime) = &engine.runtime {
            stop_helping(&dir, runtime).await;
        }
        engine.close_unless_seen().await;
    });
}

/// The Network page's numbers.
#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Charging {
    /// `helping`, `full`, `low` or `waiting`.
    state: &'static str,
    /// Kept for others.
    copy_bytes: u64,
    /// All the rest the app stores on this phone, without its own code.
    own_bytes: u64,
}

/// How helping goes, with the person's limit and the phone's free space.
#[tauri::command]
pub fn charging_help(app: AppHandle, limit_gb: u32, free_bytes: u64) -> Result<Charging, String> {
    let dir = holochain_dir(&app)?;
    let ledger = read(&dir);
    let copy = ledger.copy(size(&dir, &ledger));
    let state = match judge(copy, u64::from(limit_gb) * GB, free_bytes) {
        Verdict::Help if !HELPING.load(Ordering::SeqCst) => "waiting",
        verdict => word(verdict),
    };
    Ok(Charging {
        state,
        copy_bytes: copy,
        own_bytes: folder_bytes(&dir).saturating_sub(copy + code_bytes(&dir)),
    })
}

/// Remove what was only kept for others. What the person wrote or opened stays, and so do their
/// private chats and events (`vendor/holochain`, `copy_for_others.rs`).
#[tauri::command]
pub async fn remove_network_copy(app: AppHandle) -> Result<(), String> {
    let dir = holochain_dir(&app)?;
    let engine = ENGINE.lock().await;
    let runtime = engine
        .runtime
        .as_ref()
        .ok_or("The app is still starting.")?;
    let mut ledger = read(&dir);
    ledger.removing = true;
    write(&dir, &ledger)?;
    remove(&dir, runtime).await
}

/// Remove the copy. It is written down that this isn't finished until it is, so a phone that was
/// switched off half-way finishes it later (`finish_removing`).
async fn remove(dir: &Path, runtime: &Runtime) -> Result<(), String> {
    stop_helping(dir, runtime).await;
    Box::pin(runtime.remove_copy()).await.map_err(text)?;
    *REMOVED.lock().unwrap_or_else(PoisonError::into_inner) = Some(Instant::now());
    log::info!("the copy for others is removed");
    forget(dir)
}

/// The app was closed while it removed the copy: do the rest.
pub async fn finish_removing(dir: &Path, runtime: &Runtime) -> Result<(), String> {
    if !read(dir).removing {
        return Ok(());
    }
    log::info!("removing the rest of the copy for others");
    remove(dir, runtime).await
}

/// Nothing is kept for others here any more, also because the account is gone.
fn forget(dir: &Path) -> Result<(), String> {
    write(dir, &Ledger::default())
}

/// The account was removed from this phone, and with it everything its networks held.
pub fn signed_out(app: &AppHandle) {
    HELPING.store(false, Ordering::SeqCst);
    if let Err(e) = holochain_dir(app).and_then(|dir| forget(&dir)) {
        log::warn!("the copy's size isn't forgotten: {e}");
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_phone_switched_off_while_helping_counts_what_it_copied() {
        let dir = std::env::temp_dir().join(format!("sp-charging-{}", std::process::id()));
        std::fs::create_dir_all(&dir).expect("dir");
        let networks = ["uhC0kTest".to_string()];
        let db = dir.join("dht-uhC0kTest.db");
        std::fs::write(&db, vec![0; 100]).expect("write");
        let mut ledger = Ledger::default();
        ledger.begin(&networks, archive::network_bytes(&dir, &networks));
        write(&dir, &ledger).expect("ledger");
        std::fs::write(&db, vec![0; 400]).expect("grow");

        settle(&dir);
        let after = read(&dir);
        assert!(!after.helping());
        assert_eq!(after.copy(size(&dir, &after)), 300);
        // The person's own things grow; the copy doesn't.
        std::fs::write(&db, vec![0; 900]).expect("grow");
        settle(&dir);
        assert_eq!(read(&dir).copy(900), 300);
        std::fs::remove_dir_all(&dir).ok();
    }

    /// At the limit, or when the phone is nearly full, nothing is started: only the files are read.
    #[test]
    fn a_full_copy_or_a_full_phone_starts_nothing() {
        let root = std::env::temp_dir().join(format!("sp-full-{}", std::process::id()));
        let dir = root.join("holochain");
        assert_eq!(tick(&root, 5 * GB, 9 * GB), "nothing", "no account here");
        std::fs::create_dir_all(&dir).expect("dir");
        let mut ledger = Ledger::default();
        ledger.begin(&[], 0);
        ledger.end(2 * GB);
        write(&dir, &ledger).expect("ledger");
        assert_eq!(tick(&root, 2 * GB, 9 * GB), "full");
        assert_eq!(tick(&root, 5 * GB, GB / 2), "low");
        std::fs::remove_dir_all(&root).ok();
    }
}
