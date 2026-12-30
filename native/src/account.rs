//! The person's account on this device (ADR 0090). The 24 words name the person, exactly as on a
//! gateway (docs/IDENTITY.md), so the same words are the same person here, on a gateway and on any
//! other device; each writes with its own key (ADR 0175). The main window opens unbound; the UI
//! shows sign-up / log-in, and these commands install the hApp for that agent and bind it.

use std::time::Duration;

use archive::Calls;
use holochain::conductor::api::AppInfo;
use holochain::prelude::{AgentPubKey, AppBundleSource, InstallAppPayload, MembraneProof};
use holochain_types::app::{AppStatus, RoleSettings};
use tauri::{AppHandle, WebviewWindow};
use tauri_plugin_hc::{HolochainExt, Runtime};

use crate::migrating::app_id;
use crate::opening::{self, Found, Opening};
use crate::{steps, HAPP};

const POLL: Duration = Duration::from_millis(500);

/// Whether this device has an account; if it has, bind `window` to it (a reload re-runs
/// the page's start-up script unbound, so the UI asks on every start).
#[tauri::command]
pub async fn account_state(app: AppHandle, window: WebviewWindow) -> Result<bool, String> {
    steps::reached("the page asked for the account");
    let plugin = app.holochain().map_err(text)?;
    let runtime = plugin.try_runtime().map_err(text)?;
    let Some(info) = find(&runtime).await? else {
        return Ok(false);
    };
    // One the phone cut off before it was switched on: finish that first (ADR 0187).
    if opening::half_made(&app)?.is_some() {
        Box::pin(settle(&runtime)).await?;
    }
    // After an update that changed the network: move what is still on the old one (ADR 0131).
    tauri::async_runtime::spawn(crate::migrating::move_records(runtime.clone()));
    Box::pin(refresh(&runtime, &info)).await;
    Box::pin(bind(&app, &window)).await?;
    steps::reached("the account is open");
    Ok(true)
}

/// What a log-in returns to the UI.
#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Opened {
    /// The person's key (base64).
    agent: String,
}

/// The person's key for `seed` (base64), for the UI to ask whether the network has the account.
#[tauri::command]
pub fn account_key(seed: Vec<u8>) -> Result<String, String> {
    let person = account::key_of(&seed_bytes(seed)?).map_err(text)?;
    Ok(holo_hash::AgentPubKeyB64::from(person).to_string())
}

/// Open the account whose 32-byte seed is `seed` on this device, new or not, and bind `window` to
/// it. The device writes with a key of its own and the pass the seed signs for it (ADR 0175), so it
/// works beside the person's other devices; the seed is used once and never stored. Whether the
/// network has such an account is the UI's question, before a log-in.
#[tauri::command]
pub async fn open_account(
    app: AppHandle,
    window: WebviewWindow,
    seed: Vec<u8>,
) -> Result<Opened, String> {
    let words = seed_bytes(seed)?;
    let runtime = app.holochain().map_err(text)?.try_runtime().map_err(text)?;
    let person = account::key_of(&words).map_err(text)?;
    if Box::pin(already_here(&app, &runtime, &person)).await? {
        return Box::pin(finish(&app, &window, person)).await;
    }
    let device = new_key(&runtime).await?;
    let letterbox = account::letterbox_seed(&words, account::FIRST_TURN);
    import(&runtime, letterbox).await?;
    let proof = account::joining(&words, &device).map_err(text)?;
    Box::pin(open(&app, &window, person, device, proof)).await
}

/// Open the account a signed-in device let this one into, without the words (ADR 0175): `device`
/// is the key `link::device_key` made and `joining` what the other device signed for it.
pub async fn open(
    app: &AppHandle,
    window: &WebviewWindow,
    person: AgentPubKey,
    device: AgentPubKey,
    proof: MembraneProof,
) -> Result<Opened, String> {
    let runtime = app.holochain().map_err(text)?.try_runtime().map_err(text)?;
    if !Box::pin(already_here(app, &runtime, &person)).await? {
        opening::begin(app, &person)?;
        let _opening = Opening::start();
        install(&runtime, device, proof).await?;
    }
    Box::pin(finish(app, window, person)).await
}

/// Whether this device already has `person`'s account, begun or in use. Another person's that was
/// begun and never shown goes (ADR 0187); one in use refuses.
async fn already_here(
    app: &AppHandle,
    runtime: &Runtime,
    person: &AgentPubKey,
) -> Result<bool, String> {
    let Some(info) = find(runtime).await? else {
        return Ok(false);
    };
    match opening::judge(opening::half_made(app)?.as_deref(), person) {
        Found::CarryOn => Ok(true),
        Found::Replace => {
            log::info!("an account that was begun and never shown makes room");
            runtime
                .uninstall_app(info.installed_app_id)
                .await
                .map_err(text)?;
            Ok(false)
        }
        Found::InUse => match tokio::time::timeout(WHOSE, whose(app)).await {
            Ok(Ok(here)) if here == *person => Ok(true),
            _ => Err(TAKEN.into()),
        },
    }
}

/// How long the device may take to say whose account it has.
const WHOSE: Duration = Duration::from_secs(10);

async fn whose(app: &AppHandle) -> anyhow::Result<AgentPubKey> {
    let (own, directory) = Box::pin(crate::ask::person(app)).await?;
    own.call(&directory, "identity", "my_agent", ()).await
}

/// Bring the installed account up and bind `window` to it: the last part of opening one, and all
/// of carrying on with one.
async fn finish(
    app: &AppHandle,
    window: &WebviewWindow,
    person: AgentPubKey,
) -> Result<Opened, String> {
    let _opening = Opening::start();
    let runtime = app.holochain().map_err(text)?.try_runtime().map_err(text)?;
    Box::pin(settle(&runtime)).await?;
    // A new cell can start with the coordinators the conductor stored for its DNA (ADR 0063).
    if let Some(info) = find(&runtime).await? {
        Box::pin(refresh(&runtime, &info)).await;
    }
    Box::pin(bind(app, window)).await?;
    let agent = holo_hash::AgentPubKeyB64::from(person).to_string();
    Ok(Opened { agent })
}

/// Another account is open here. The UI looks for this text (`holo/account.ts`).
const TAKEN: &str = "This device already has an account. Sign out first.";

/// A key of this device's own, made here and kept in its keystore.
pub async fn new_key(runtime: &Runtime) -> Result<AgentPubKey, String> {
    let mut own = [0_u8; 32];
    rand::RngCore::fill_bytes(&mut rand::thread_rng(), &mut own);
    import(runtime, own).await
}

/// Import the seed into the keystore, or reuse it: lair never deletes an entry, so logging in
/// again after signing out finds the key already there (a UNIQUE constraint on its key).
pub async fn import(runtime: &Runtime, seed: [u8; 32]) -> Result<AgentPubKey, String> {
    match runtime.import_key_seed(seed).await {
        Ok(agent) => Ok(agent),
        Err(e) if e.to_string().contains("UNIQUE") => account::key_of(&seed).map_err(text),
        Err(e) => Err(e.to_string()),
    }
}

pub fn seed_bytes(seed: Vec<u8>) -> Result<[u8; 32], String> {
    seed.try_into()
        .map_err(|_| "A recovery phrase is 32 bytes.".to_string())
}

/// The person's app for this version; on the first start after an update that changed the
/// network, the account is carried over from the previous version (ADR 0131).
pub async fn find(runtime: &Runtime) -> Result<Option<AppInfo>, String> {
    let id = app_id().await.map_err(text)?;
    let apps = runtime.list_apps().await.map_err(text)?;
    if let Some(app) = apps.iter().find(|app| app.installed_app_id == id) {
        return Ok(Some(app.clone()));
    }
    Box::pin(crate::migrating::carry_over(runtime))
        .await
        .map_err(text)
}

async fn install(
    runtime: &Runtime,
    device: AgentPubKey,
    proof: MembraneProof,
) -> Result<(), String> {
    let payload = installing(app_id().await.map_err(text)?, device, Some(proof));
    Box::pin(runtime.install_app(payload)).await.map_err(text)?;
    Ok(())
}

/// The bundled hApp as app `id` for `device`; every role joins with `proof` when there is one.
pub fn installing(
    id: String,
    device: AgentPubKey,
    proof: Option<MembraneProof>,
) -> InstallAppPayload {
    let settings = |proof: MembraneProof| {
        ROLES
            .iter()
            .map(|role| {
                let settings = RoleSettings::Provisioned {
                    membrane_proof: Some(proof.clone()),
                    modifiers: None,
                    init_properties: None,
                };
                ((*role).to_string(), settings)
            })
            .collect()
    };
    InstallAppPayload {
        source: AppBundleSource::Bytes(HAPP.to_vec().into()),
        agent_key: Some(device),
        installed_app_id: Some(id),
        network_seed: None,
        roles_settings: proof.map(settings),
        ignore_genesis_failure: false,
        restore_from_dht: false,
    }
}

/// The hApp's roles (`happ/happ.yaml`).
const ROLES: [&str; 3] = ["directory", "project", "conversation"];

/// Bring the app to Enabled. `leaving::sign_out` uninstalls the app, which ends the wait.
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
pub async fn bind(app: &AppHandle, window: &WebviewWindow) -> Result<(), String> {
    let plugin = app.holochain().map_err(text)?;
    let id = app_id().await.map_err(text)?;
    Box::pin(plugin.rebind_window(window.label(), Some(id)))
        .await
        .map_err(text)
}

#[allow(clippy::needless_pass_by_value)] // used as `map_err(text)`
pub fn text(error: impl std::fmt::Display) -> String {
    error.to_string()
}
