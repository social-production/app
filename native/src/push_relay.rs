//! A push relay on an always-on desktop (ADR 0150). Once the group has voted this desktop in
//! and its operator was given the app's push keys, it wakes people's closed apps the way the
//! seed does (`push_relay_host.rs`). The keys live in `push-relay.json` in the app's data
//! folder, never on the network; the Network page applies, shows the state and saves the keys.

use std::path::{Path, PathBuf};

use archive::Calls;
use holochain::prelude::{ActionHash, AgentPubKey};
use serde::Serialize;
use tauri::{AppHandle, Manager};
use tauri_plugin_hc::HolochainExt;

pub(crate) fn keys_path(data_dir: &Path) -> PathBuf {
    data_dir.join("push-relay.json")
}

pub(crate) fn data_dir(app: &AppHandle) -> Result<PathBuf, String> {
    Ok(app
        .path()
        .app_data_dir()
        .map_err(|e| e.to_string())?
        .join("holochain"))
}

/// Start relaying if this desktop holds keys.
#[cfg(desktop)]
pub fn serve(
    calls: crate::archivist::OnDevice,
    directory: holochain::prelude::CellId,
    dir: PathBuf,
) {
    crate::push_relay_host::serve(calls, directory, dir);
}

#[derive(Serialize, Debug)]
pub struct RelayState {
    /// This desktop holds relay keys (it relays from its next start).
    keys: bool,
    /// It can relay at all: desktops only.
    possible: bool,
    /// Where members stand on it: "pending", "approved", "grace" or "frozen"; `None` before
    /// it applied (or while the network can't say).
    standing: Option<String>,
}

#[derive(serde::Deserialize, Debug)]
struct Listed {
    agent: AgentPubKey,
    standing: String,
}

#[tauri::command]
pub async fn push_relay_state(app: AppHandle) -> Result<RelayState, String> {
    let keys = keys_path(&data_dir(&app)?).exists();
    let standing = if cfg!(desktop) {
        Box::pin(standing(&app))
            .await
            .inspect_err(|e| log::warn!("push relay standing: {e:#}"))
            .ok()
            .flatten()
    } else {
        None
    };
    Ok(RelayState {
        keys,
        possible: cfg!(desktop),
        standing,
    })
}

/// This desktop's newest application in the directory's list (its archivist is the relay).
async fn standing(app: &AppHandle) -> anyhow::Result<Option<String>> {
    let runtime = app.holochain()?.try_runtime()?;
    let Some((calls, cells)) = Box::pin(crate::archivist::existing(&runtime)).await? else {
        return Ok(None);
    };
    let all: Vec<Listed> = calls
        .call(&cells.directory, "relays", "list_relays", ())
        .await?;
    let mine = all.into_iter().find(|r| r.agent == calls.agent);
    Ok(mine.map(|r| r.standing))
}

/// Save the keys the operator was given (JSON: `{ fcm, apns }`); used from the next start.
#[tauri::command]
pub fn set_push_relay_keys(app: AppHandle, keys: serde_json::Value) -> Result<(), String> {
    let fields = keys.as_object().ok_or("the keys are a JSON object")?;
    if !fields.keys().all(|k| k == "fcm" || k == "apns") {
        return Err("the keys file holds `fcm` and `apns` only".into());
    }
    let bytes = serde_json::to_vec_pretty(&keys).map_err(|e| e.to_string())?;
    std::fs::write(keys_path(&data_dir(&app)?), bytes).map_err(|e| e.to_string())
}

#[derive(Serialize, Debug)]
struct PushRelay {
    name: String,
    area: String,
}

/// Apply as a push relay: the group then votes on this desktop (its archivist is the relay).
#[tauri::command]
pub async fn apply_push_relay(app: AppHandle, name: String, area: String) -> Result<(), String> {
    let run = async {
        let runtime = app.holochain()?.try_runtime()?;
        let (calls, cells) = Box::pin(crate::archivist::open(&runtime)).await?;
        let relay = PushRelay { name, area };
        let _: ActionHash = calls
            .call(&cells.directory, "relays", "apply_relay", relay)
            .await?;
        anyhow::Ok(())
    };
    Box::pin(run).await.map_err(|e| format!("{e:#}"))
}
