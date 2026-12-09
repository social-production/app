//! The desktop updates itself (LAUNCH.md §4, ADR 0134): CI signs each build with the
//! project's update key and publishes `latest.json` on the `desktop-latest` release; the app
//! checks it, and on the person's say-so downloads, verifies the signature and restarts.
//!
//! The public key is compiled in from `SP_UPDATER_PUBKEY` (CI sets it from a repository
//! variable). A build without it, such as a local one, never updates itself.

use serde::Serialize;
use tauri::AppHandle;
#[cfg(desktop)]
use tauri_plugin_updater::UpdaterExt;

#[cfg(desktop)]
const PUBKEY: Option<&str> = option_env!("SP_UPDATER_PUBKEY");
#[cfg(desktop)]
const ENDPOINT: &str =
    "https://github.com/social-production/app/releases/download/desktop-latest/latest.json";

/// The Network page's This device card: this version, and a newer one if there is.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateState {
    pub current: String,
    /// The newer version, if the release has one.
    pub available: Option<String>,
    /// False for builds without the update key: nothing to check.
    pub enabled: bool,
}

#[cfg(desktop)]
fn updater(app: &AppHandle) -> Result<Option<tauri_plugin_updater::Updater>, String> {
    let Some(key) = PUBKEY.filter(|k| !k.is_empty()) else {
        return Ok(None);
    };
    let endpoint = ENDPOINT.parse().map_err(|e| format!("{e}"))?;
    app.updater_builder()
        .pubkey(key)
        .endpoints(vec![endpoint])
        .and_then(tauri_plugin_updater::UpdaterBuilder::build)
        .map(Some)
        .map_err(|e| e.to_string())
}

/// Phones get updates from their store (ADR 0143): nothing to check.
#[cfg(mobile)]
#[tauri::command]
#[allow(clippy::unused_async)]
pub async fn check_update(app: AppHandle) -> Result<UpdateState, String> {
    Ok(UpdateState {
        current: app.package_info().version.to_string(),
        available: None,
        enabled: false,
    })
}

#[cfg(mobile)]
#[tauri::command]
#[allow(clippy::unused_async)]
pub async fn install_update(_app: AppHandle) -> Result<(), String> {
    Err("Update the app from your phone's app store.".into())
}

/// Whether a newer version is published.
#[cfg(desktop)]
#[tauri::command]
pub async fn check_update(app: AppHandle) -> Result<UpdateState, String> {
    let current = app.package_info().version.to_string();
    let Some(updater) = updater(&app)? else {
        return Ok(UpdateState {
            current,
            available: None,
            enabled: false,
        });
    };
    let update = updater.check().await.map_err(|e| e.to_string())?;
    Ok(UpdateState {
        current,
        available: update.map(|u| u.version),
        enabled: true,
    })
}

/// Download the newer version, check its signature, install it and restart.
#[cfg(desktop)]
#[tauri::command]
pub async fn install_update(app: AppHandle) -> Result<(), String> {
    let Some(updater) = updater(&app)? else {
        return Err("This build doesn't update itself.".into());
    };
    let Some(update) = updater.check().await.map_err(|e| e.to_string())? else {
        return Ok(());
    };
    update
        .download_and_install(|_, _| {}, || {})
        .await
        .map_err(|e| e.to_string())?;
    app.restart();
}
