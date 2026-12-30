//! "Pass calls on" (ADR 0209), from Network › Help: once the group voted this desktop in as a relay
//! (`push_relay.rs`, one vote for both jobs), it can pass the sound of calls on between two phones
//! that can't reach each other. This is the choice and what the page shows of it; the relay is
//! `call_relay_host.rs`. Turning it on or off needs no restart.

use serde::{Deserialize, Serialize};
use tauri::AppHandle;

/// The port TURN servers use; the person forwards it on their router.
pub const DEFAULT_PORT: u16 = 3478;

/// What the person chose, in `call-relay.json` in the app's data folder.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Settings {
    pub enabled: bool,
    pub port: u16,
    /// Where phones reach it, as typed: `http://host:port`.
    pub public_url: String,
    /// The relay's keys (`call_relay::Keys`), made when it is first turned on and never shown.
    pub keys: String,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            enabled: false,
            port: DEFAULT_PORT,
            public_url: String::new(),
            keys: String::new(),
        }
    }
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CallRelayState {
    enabled: bool,
    port: u16,
    public_url: String,
    running: bool,
    error: Option<String>,
}

#[cfg(desktop)]
mod on_desktops {
    use std::path::{Path, PathBuf};
    use std::sync::atomic::Ordering;
    use std::time::Duration;

    use tauri_plugin_hc::HolochainExt;
    use tokio::sync::Mutex;

    use super::{AppHandle, CallRelayState, Settings};
    use crate::call_relay_host::{public_at, shown, Host};
    use crate::push_relay::data_dir;

    /// How often it asks whether members still want it.
    const EVERY: Duration = Duration::from_mins(10);
    const AGAIN: Duration = Duration::from_mins(1);

    static HOST: Mutex<Host> = Mutex::const_new(Host::new());

    fn path(data_dir: &Path) -> PathBuf {
        data_dir.join("call-relay.json")
    }

    fn read(data_dir: &Path) -> Settings {
        std::fs::read(path(data_dir))
            .ok()
            .and_then(|bytes| serde_json::from_slice(&bytes).ok())
            .unwrap_or_default()
    }

    fn save(data_dir: &Path, settings: &Settings) -> Result<(), String> {
        let json = serde_json::to_vec_pretty(settings).map_err(|e| e.to_string())?;
        std::fs::write(path(data_dir), json).map_err(|e| e.to_string())
    }

    /// Look now and then, for as long as the app runs.
    pub fn start(app: AppHandle) {
        tauri::async_runtime::spawn(async move {
            loop {
                let looked = Box::pin(look(&app)).await;
                if let Err(e) = &looked {
                    log::warn!("call relay: {e:#}");
                }
                tokio::time::sleep(if looked.is_ok() { EVERY } else { AGAIN }).await;
            }
        });
    }

    async fn look(app: &AppHandle) -> anyhow::Result<()> {
        let mut host = HOST.lock().await;
        let settings = read(&data_dir(app).map_err(anyhow::Error::msg)?);
        let wakes = crate::push_relay_host::WAKING.load(Ordering::Relaxed);
        if !settings.enabled && !wakes && host.quiet() {
            return Ok(());
        }
        let runtime = app.holochain()?.try_runtime()?;
        let Some((calls, cells)) = Box::pin(crate::archivist::existing(&runtime)).await? else {
            host.stop();
            return Ok(());
        };
        host.look(&calls, &calls.agent, &cells.directory, &settings, wakes)
            .await
    }

    pub fn state(app: &AppHandle) -> Result<CallRelayState, String> {
        let settings = read(&data_dir(app)?);
        let (running, error) = shown();
        Ok(CallRelayState {
            enabled: settings.enabled,
            port: settings.port,
            public_url: settings.public_url,
            running,
            error,
        })
    }

    pub async fn set(
        app: &AppHandle,
        enabled: bool,
        port: u16,
        public_url: &str,
    ) -> Result<(), String> {
        let dir = data_dir(app)?;
        let before = read(&dir);
        let mut next = Settings {
            enabled,
            ..before.clone()
        };
        if enabled {
            next.public_url = crate::helping::public_origin(public_url)?;
            public_at(&next.public_url).await?;
            if port == 0 {
                return Err("Choose the port you forwarded (1-65535).".into());
            }
            next.port = port;
            if call_relay::Keys::from_text(&next.keys).is_none() {
                next.keys = call_relay::Keys::new()
                    .ok_or("no randomness for the relay's keys")?
                    .to_text();
            }
        }
        save(&dir, &next)?;
        let looked = Box::pin(look(app)).await;
        let (running, error) = shown();
        if !enabled || running {
            return Ok(());
        }
        // It didn't start: as before, and the person hears why.
        save(&dir, &before)?;
        HOST.lock().await.stop();
        Err(error.unwrap_or_else(|| {
            looked.err().map_or_else(
                || "Members haven’t said yes to this computer.".into(),
                |e| format!("{e:#}"),
            )
        }))
    }
}

#[cfg(desktop)]
pub use on_desktops::start;

/// Null on phones, which can't.
#[tauri::command]
pub fn call_relay_state(app: AppHandle) -> Result<Option<CallRelayState>, String> {
    #[cfg(desktop)]
    return on_desktops::state(&app).map(Some);
    #[cfg(mobile)]
    {
        let _ = app;
        Ok(None)
    }
}

/// Turn it on at the address people reach, or off. It runs, or doesn't, once this returns.
#[tauri::command]
pub async fn set_call_relay(
    app: AppHandle,
    enabled: bool,
    port: u16,
    public_url: String,
) -> Result<(), String> {
    #[cfg(desktop)]
    return Box::pin(on_desktops::set(&app, enabled, port, &public_url)).await;
    #[cfg(mobile)]
    {
        let _ = (app, enabled, port, public_url);
        Err("Only the desktop app can help the network this way.".into())
    }
}
