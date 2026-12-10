//! The person's account on this device (ADR 0090). The agent key is the recovery phrase's
//! seed, exactly as on a gateway (docs/IDENTITY.md), so the same 24 words give the same
//! person here, on a gateway and on any other device. The main window opens unbound; the UI
//! shows sign-up / log-in, and these commands install the hApp for that agent and bind it.

use std::time::Duration;

use holochain::conductor::api::AppInfo;
use holochain::prelude::{AgentPubKey, AppBundleSource, InstallAppPayload};
use holochain_types::app::AppStatus;
use tauri::{AppHandle, WebviewWindow};
use tauri_plugin_hc::{HolochainExt, Runtime};

use crate::migrating::app_id;
use crate::retire::Retirement;
use crate::HAPP;

const POLL: Duration = Duration::from_millis(500);

/// Whether this device has an account; if it has, bind `window` to it (a reload re-runs
/// the page's start-up script unbound, so the UI asks on every start).
#[tauri::command]
pub async fn account_state(app: AppHandle, window: WebviewWindow) -> Result<bool, String> {
    let plugin = app.holochain().map_err(text)?;
    let runtime = plugin.try_runtime().map_err(text)?;
    let Some(info) = find(&runtime).await? else {
        return Ok(false);
    };
    // After an update that changed the network: move what is still on the old one (ADR 0131).
    tauri::async_runtime::spawn(crate::migrating::move_records(runtime.clone()));
    Box::pin(refresh(&runtime, &info)).await;
    Box::pin(bind(&app, &window)).await?;
    Ok(true)
}

/// What a log-in returns to the UI.
#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Opened {
    /// The agent key (base64).
    agent: String,
}

/// The signed statement that retires gateways' hosted copies of the account of `seed`
/// (ADR 0092). A log-in sends it *before* restoring (ADR 0128), so no other node writes to
/// the chain while it comes here; it also names the agent, for the UI's "is there an account?"
#[tauri::command]
pub fn account_retirement(seed: Vec<u8>) -> Result<Retirement, String> {
    let seed = seed_bytes(seed)?;
    let agent = agent_of(&seed)?;
    crate::retire::sign(&seed, &holo_hash::AgentPubKeyB64::from(agent).to_string())
}

/// Create (`restore: false`) or log in to (`restore: true`) the account whose 32-byte seed
/// is `seed`, then bind `window` to it. A log-in waits as long as the history takes to
/// arrive and never starts a second chain in its place (ADR 0128): `sign_out` cancels it.
#[tauri::command]
pub async fn open_account(
    app: AppHandle,
    window: WebviewWindow,
    seed: Vec<u8>,
    restore: bool,
) -> Result<Opened, String> {
    let seed = seed_bytes(seed)?;
    let plugin = app.holochain().map_err(text)?;
    let runtime = plugin.try_runtime().map_err(text)?;
    if find(&runtime).await?.is_some() {
        return Err("This device already has an account. Sign out first.".into());
    }
    let _opening = Opening::start();
    let agent = import(&runtime, seed).await?;
    install(&runtime, &agent, restore).await?;
    Box::pin(settle(&runtime)).await?;
    // A new cell can start with the coordinators the conductor stored for its DNA (ADR 0063).
    if let Some(info) = find(&runtime).await? {
        Box::pin(refresh(&runtime, &info)).await;
    }
    Box::pin(bind(&app, &window)).await?;
    let agent = holo_hash::AgentPubKeyB64::from(agent).to_string();
    Ok(Opened { agent })
}

/// Set while an account is being created or restored (ADR 0128): nothing else may write to its
/// chain then, or a log-in could fork it (`nodes::start_light` waits).
pub static OPENING: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);

/// Holds `OPENING` for the length of `open_account`, however it ends.
struct Opening;

impl Opening {
    fn start() -> Self {
        OPENING.store(true, std::sync::atomic::Ordering::SeqCst);
        Self
    }
}

impl Drop for Opening {
    fn drop(&mut self) {
        OPENING.store(false, std::sync::atomic::Ordering::SeqCst);
    }
}

/// Remove the account from this device (its chain stays on the network; the words bring it
/// back). The window goes back to sign-up / log-in.
#[tauri::command]
pub async fn sign_out(app: AppHandle, window: WebviewWindow) -> Result<(), String> {
    let plugin = app.holochain().map_err(text)?;
    let runtime = plugin.try_runtime().map_err(text)?;
    Box::pin(plugin.rebind_window(window.label(), None))
        .await
        .map_err(text)?;
    if let Some(app) = find(&runtime).await? {
        runtime
            .uninstall_app(app.installed_app_id)
            .await
            .map_err(text)?;
    }
    Ok(())
}

/// Import the seed into the keystore, or reuse it: lair never deletes an entry, so logging in
/// again after signing out finds the key already there (a UNIQUE constraint on its key).
async fn import(runtime: &Runtime, seed: [u8; 32]) -> Result<AgentPubKey, String> {
    match runtime.import_key_seed(seed).await {
        Ok(agent) => Ok(agent),
        Err(e) if e.to_string().contains("UNIQUE") => agent_of(&seed),
        Err(e) => Err(e.to_string()),
    }
}

fn seed_bytes(seed: Vec<u8>) -> Result<[u8; 32], String> {
    seed.try_into()
        .map_err(|_| "A recovery phrase is 32 bytes.".to_string())
}

/// The agent key of `seed`, without touching the keystore.
fn agent_of(seed: &[u8; 32]) -> Result<AgentPubKey, String> {
    let mut public = [0_u8; sodoken::sign::PUBLICKEYBYTES];
    let mut secret =
        sodoken::SizedLockedArray::<{ sodoken::sign::SECRETKEYBYTES }>::new().map_err(text)?;
    sodoken::sign::seed_keypair(&mut public, &mut secret.lock(), seed).map_err(text)?;
    Ok(AgentPubKey::from_raw_32(public.to_vec()))
}

/// The person's app for this version; on the first start after an update that changed the
/// network, the account is carried over from the previous version (ADR 0131).
async fn find(runtime: &Runtime) -> Result<Option<AppInfo>, String> {
    let id = app_id().await.map_err(text)?;
    let apps = runtime.list_apps().await.map_err(text)?;
    if let Some(app) = apps.iter().find(|app| app.installed_app_id == id) {
        return Ok(Some(app.clone()));
    }
    Box::pin(crate::migrating::carry_over(runtime, &apps))
        .await
        .map_err(text)
}

async fn install(runtime: &Runtime, agent: &AgentPubKey, restore: bool) -> Result<(), String> {
    let payload = InstallAppPayload {
        source: AppBundleSource::Bytes(HAPP.to_vec().into()),
        agent_key: Some(agent.clone()),
        installed_app_id: Some(app_id().await.map_err(text)?),
        network_seed: None,
        roles_settings: None,
        ignore_genesis_failure: false,
        restore_from_dht: restore,
    };
    Box::pin(runtime.install_app(payload)).await.map_err(text)?;
    Ok(())
}

/// Bring the app to Enabled. A restore runs in the background until the chain arrives, for
/// as long as that takes: starting a fresh chain instead would fork the account (ADR 0128).
/// `sign_out` uninstalls the app, which ends the wait.
async fn settle(runtime: &Runtime) -> Result<(), String> {
    loop {
        let app = find(runtime)
            .await?
            .ok_or_else(|| "Log-in cancelled.".to_string())?;
        match app.status {
            AppStatus::Enabled => return Ok(()),
            AppStatus::Disabled(_) => {
                runtime
                    .enable_app(app.installed_app_id)
                    .await
                    .map_err(text)?;
            }
            AppStatus::AwaitingRestore => tokio::time::sleep(POLL).await,
            AppStatus::Unrecoverable(_, reason) => {
                log::warn!("restore failed for good: {reason:?}");
                runtime
                    .uninstall_app(app.installed_app_id)
                    .await
                    .map_err(text)?;
                return Err("This account can't be restored: the network holds proof that it was used on two devices at once.".into());
            }
            AppStatus::AwaitingMemproofs => {
                return Err("The app is waiting for membrane proofs.".into());
            }
        }
    }
}

/// The bundled coordinators for the person's cells (ADR 0127); a failure only logs.
async fn refresh(runtime: &Runtime, info: &AppInfo) {
    if let Err(e) = Box::pin(crate::coordinators::refresh(runtime, info)).await {
        log::warn!("coordinators: {e:#}");
    }
}

/// Always rebind, even when the window is already bound: after a reload the page's injected
/// app id is empty again, and only the rebind event sets it.
async fn bind(app: &AppHandle, window: &WebviewWindow) -> Result<(), String> {
    let plugin = app.holochain().map_err(text)?;
    let id = app_id().await.map_err(text)?;
    Box::pin(plugin.rebind_window(window.label(), Some(id)))
        .await
        .map_err(text)
}

#[allow(clippy::needless_pass_by_value)] // used as `map_err(text)`
fn text(error: impl std::fmt::Display) -> String {
    error.to_string()
}
