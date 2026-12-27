//! This desktop's part of the Network page (ADR 0132): its archivist says once an hour what
//! the desktop is (storage, data held, whether it helps others find the network), and the
//! index sums every node's note for `feed_index`'s `network` route.

use std::path::{Path, PathBuf};

use archive::network::NodeNote;
use archive::{Calls, PeopleIndex};
use holochain_types::prelude::CellId;

use crate::{helping, storage};

/// What this desktop says about itself; `dnas` are the networks it is in now, whose shared
/// databases are the network data it holds (`archive::network_bytes`).
pub fn note(data_dir: &Path, dnas: &[String]) -> NodeNote {
    NodeNote {
        kind: "desktop".into(),
        storage: storage::mode(data_dir).name().into(),
        version: env!("CARGO_PKG_VERSION").into(),
        held_bytes: archive::network_bytes(data_dir, dnas),
        index: storage::mode(data_dir).runs_index(),
        help: helping::read(data_dir).enabled,
        hosted: 0,
    }
}

/// Announce this desktop (when given the DNAs it is in) and refresh the network summary in `people`.
pub async fn round(
    calls: &impl Calls,
    directory: &CellId,
    people: &PeopleIndex,
    data_dir: Option<PathBuf>,
    announce: Option<Vec<String>>,
) -> anyhow::Result<usize> {
    if let (Some(dnas), Some(dir)) = (announce, data_dir) {
        let text = serde_json::to_string(&note(&dir, &dnas))?;
        let _: serde::de::IgnoredAny = calls
            .call(directory, "health", "announce_node", text)
            .await?;
    }
    archive::network_round(calls, directory, people.network()).await
}

/// Bytes in `dir` and below (files only; unreadable entries count as nothing).
pub fn folder_bytes(dir: &Path) -> u64 {
    let Ok(entries) = std::fs::read_dir(dir) else {
        return 0;
    };
    entries
        .flatten()
        .map(|entry| match entry.metadata() {
            Ok(meta) if meta.is_dir() => folder_bytes(&entry.path()),
            Ok(meta) => meta.len(),
            Err(_) => 0,
        })
        .sum()
}

/// The app's own code in Holochain's folder `dir`, made ready for this device: some 650 MB, the same
/// for everyone, and nothing a person wrote or opened.
pub fn code_bytes(dir: &Path) -> u64 {
    ["wasm.db", "wasm.db-wal", "wasm.db-shm"]
        .iter()
        .filter_map(|name| std::fs::metadata(dir.join("databases").join(name)).ok())
        .map(|meta| meta.len())
        .sum()
}

/// The Network page's "This device" tab (ADR 0132).
#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DeviceStorage {
    pub mode: String,
    pub held_bytes: u64,
    /// "Use at most N GB" (ADR 0037); `None` means no limit.
    pub limit_gb: Option<u32>,
    /// Set by `SP_STORAGE`, so the page can't change it.
    pub fixed: bool,
    pub version: String,
}

fn data_dir(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    use tauri::Manager;
    app.path()
        .app_data_dir()
        .map(|d| d.join("holochain"))
        .map_err(|e| e.to_string())
}

/// What this device holds and how it's set.
#[tauri::command]
pub fn device_storage(app: tauri::AppHandle) -> Result<DeviceStorage, String> {
    let dir = data_dir(&app)?;
    Ok(DeviceStorage {
        mode: storage::mode(&dir).name().into(),
        held_bytes: folder_bytes(&dir),
        limit_gb: storage::limit_gb(&dir),
        fixed: std::env::var("SP_STORAGE").is_ok(),
        version: env!("CARGO_PKG_VERSION").into(),
    })
}

/// Save the Storage choice and limit, then restart (the mode decides what starts).
#[tauri::command]
pub fn set_device_storage(
    app: tauri::AppHandle,
    mode: String,
    limit_gb: Option<u32>,
) -> Result<(), String> {
    let dir = data_dir(&app)?;
    storage::save(&dir, &mode, limit_gb)?;
    app.request_restart();
    Ok(())
}

/// The DNAs (spaces and chats included) of every app on this desktop: the networks it is in.
pub async fn dnas(runtime: &tauri_plugin_hc::Runtime) -> Vec<String> {
    use holochain::conductor::api::CellInfo;
    let apps = runtime.list_apps().await.unwrap_or_default();
    apps.iter()
        .flat_map(|a| a.cell_info.values().flatten())
        .filter_map(|c| match c {
            CellInfo::Provisioned(c) => Some(c.cell_id.dna_hash().to_string()),
            CellInfo::Cloned(c) => Some(c.cell_id.dna_hash().to_string()),
            CellInfo::Stem(_) => None,
        })
        .collect()
}

/// A light desktop runs no index, so no archivist says what it is: the person's own agent
/// announces it instead, hourly, once there is an account on this device (ADR 0132).
pub fn start_light(handle: tauri::AppHandle) {
    tauri::async_runtime::spawn(async move {
        tokio::time::sleep(std::time::Duration::from_mins(2)).await;
        loop {
            if let Err(e) = Box::pin(announce_light(&handle)).await {
                log::info!("light desktop not announced: {e:#}");
            }
            tokio::time::sleep(std::time::Duration::from_hours(1)).await;
        }
    });
}

async fn announce_light(handle: &tauri::AppHandle) -> anyhow::Result<()> {
    use tauri::Manager;
    use tauri_plugin_hc::HolochainExt;
    // A log-in restoring its history must be the only writer (ADR 0128); try next hour.
    if crate::opening::OPENING.load(std::sync::atomic::Ordering::SeqCst) {
        anyhow::bail!("an account is being opened");
    }
    let dir = handle.path().app_data_dir()?.join("holochain");
    let runtime = handle.holochain()?.try_runtime()?;
    let dnas = dnas(&runtime).await;
    let (person, directory) = crate::ask::person(handle).await?;
    let text = serde_json::to_string(&note(&dir, &dnas))?;
    let _: serde::de::IgnoredAny = person
        .call(&directory, "health", "announce_node", text)
        .await?;
    Ok(())
}
