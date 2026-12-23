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

#[cfg(any(mobile, test))]
#[cfg_attr(test, allow(dead_code))]
const ANDROID_NEWEST: &str =
    "https://github.com/social-production/app/releases/download/android-latest/android.json";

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

/// The Android app from the About page looks for a newer one itself (ADR 0177); CI builds only that
/// one with `SP_DIRECT_UPDATES`. The app stores update theirs: nothing to check.
#[cfg(mobile)]
#[tauri::command]
pub async fn check_update(app: AppHandle) -> Result<UpdateState, String> {
    let current = app.package_info().version.to_string();
    if option_env!("SP_DIRECT_UPDATES").is_none_or(str::is_empty) {
        return Ok(UpdateState {
            current,
            available: None,
            enabled: false,
        });
    }
    let newest = tauri::async_runtime::spawn_blocking(newest_android)
        .await
        .map_err(|e| e.to_string())??;
    Ok(UpdateState {
        available: newer(&newest, &current).then_some(newest),
        current,
        enabled: true,
    })
}

// Compiled in tests too: CI builds the phone apps only after a merge.
#[cfg(any(mobile, test))]
#[cfg_attr(test, allow(dead_code))]
fn newest_android() -> Result<String, String> {
    #[derive(serde::Deserialize)]
    struct Newest {
        version: String,
    }
    let text = reqwest::blocking::Client::builder()
        .timeout(std::time::Duration::from_secs(20))
        .build()
        .and_then(|c| c.get(ANDROID_NEWEST).send())
        .and_then(reqwest::blocking::Response::error_for_status)
        .and_then(reqwest::blocking::Response::text)
        .map_err(|e| e.to_string())?;
    serde_json::from_str::<Newest>(&text)
        .map(|n| n.version)
        .map_err(|e| e.to_string())
}

/// Whether version `a` is higher than `b` ("0.1.10" is higher than "0.1.9"). Anything that isn't
/// three numbers is not.
#[cfg(any(mobile, test))]
fn newer(a: &str, b: &str) -> bool {
    let parts = |v: &str| -> Option<[u64; 3]> {
        let numbers: Vec<u64> = v
            .split('.')
            .map(str::parse)
            .collect::<Result<_, _>>()
            .ok()?;
        numbers.try_into().ok()
    };
    matches!((parts(a), parts(b)), (Some(a), Some(b)) if a > b)
}

#[cfg(mobile)]
#[tauri::command]
#[allow(clippy::unused_async)]
pub async fn install_update(_app: AppHandle) -> Result<(), String> {
    // The page opens the download itself (`SpUpdate`, UpdateBridge.kt).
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

#[cfg(test)]
mod tests {
    use super::newer;

    #[test]
    fn a_higher_number_is_newer() {
        assert!(newer("0.1.10", "0.1.9"));
        assert!(newer("0.2.0", "0.1.99"));
        assert!(!newer("0.1.9", "0.1.9"));
        assert!(!newer("0.1.8", "0.1.9"));
        assert!(!newer("", "0.1.9"));
        assert!(!newer("0.1.x", "0.1.9"));
    }
}
