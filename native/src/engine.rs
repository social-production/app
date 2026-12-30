//! The device's one node on Android (ADR 0183). The app's window or a job may start it, whichever
//! comes first, and the other uses the same one: two nodes would open the same data twice.
#![cfg_attr(not(target_os = "android"), allow(dead_code))]

use std::path::Path;
use std::sync::LazyLock;

use tauri::{AppHandle, Emitter};
use tauri_plugin_hc::{
    HolochainExt, HolochainPluginConfig, NetworkConfig, Runtime, SharedLockedArray, EVENT_READY,
    EVENT_SETUP_FAILED,
};
use tokio::sync::Mutex;

use crate::network::GOODBYE;

pub static ENGINE: LazyLock<Mutex<Engine>> = LazyLock::new(Mutex::default);

#[derive(Default)]
pub struct Engine {
    pub runtime: Option<Runtime>,
    /// The app's window was opened in this process. When it goes, so does the process.
    window: bool,
}

impl Engine {
    async fn open(
        &mut self,
        passphrase: SharedLockedArray,
        dir: &Path,
        network: NetworkConfig,
    ) -> Result<Runtime, String> {
        crate::ready_zomes::offer(); // Android may start the node without the app's page
        if let Some(runtime) = &self.runtime {
            log::info!("the node is running already");
            return Ok(runtime.clone());
        }
        crate::charging::settle(dir);
        let start = Runtime::new_with_network_config(passphrase, dir.into(), network);
        let runtime = Box::pin(start).await.map_err(|e| e.to_string())?;
        self.runtime = Some(runtime.clone());
        Ok(runtime)
    }

    /// Leave the network and close the node, unless the app is open.
    pub async fn close_unless_seen(&mut self) {
        if self.window {
            return;
        }
        let Some(runtime) = self.runtime.take() else {
            return;
        };
        match tokio::time::timeout(GOODBYE, runtime.stop()).await {
            Ok(Ok(())) => log::info!("left the network"),
            Ok(Err(e)) => log::warn!("leaving the network: {e}"),
            Err(_) => log::warn!("leaving the network took too long"),
        }
    }
}

/// For a job: whether the node runs, after starting it if there is no window to do that. Not from
/// inside the async runtime: looking for a server blocks.
pub fn running_or_start(dir: &Path) -> Result<bool, String> {
    let (running, window) = tauri::async_runtime::block_on(async {
        let engine = ENGINE.lock().await;
        (engine.runtime.is_some(), engine.window)
    });
    if running || window {
        return Ok(running);
    }
    let passphrase = crate::keystore::passphrase(dir).map_err(|e| e.to_string())?;
    let network = crate::network::config(&crate::servers::choose(dir, None));
    tauri::async_runtime::block_on(Box::pin(async {
        let mut engine = ENGINE.lock().await;
        // The app may have been opened meanwhile: then its own start is under way.
        if engine.window {
            return Ok(engine.runtime.is_some());
        }
        engine.open(passphrase, dir, network).await.map(|_| true)
    }))
}

/// For the app's window: the node a job started, or a new one. Says so the way the plugin does.
pub fn start_for_window(
    app: &AppHandle,
    passphrase: SharedLockedArray,
    config: HolochainPluginConfig,
) {
    let app = app.clone();
    let dir = config.data_dir.clone();
    tauri::async_runtime::spawn(Box::pin(async move {
        let opened = {
            let mut engine = ENGINE.lock().await;
            engine.window = true;
            engine
                .open(passphrase, &config.data_dir, config.network)
                .await
        };
        let shown = match opened {
            Ok(runtime) => Box::pin(hand_over(&app, runtime)).await,
            Err(e) => Err(e),
        };
        let told = match shown {
            Ok(()) => app.emit(EVENT_READY, ()),
            Err(e) => app.emit(EVENT_SETUP_FAILED, e),
        };
        if let Err(e) = told {
            log::error!("nobody heard that the node started: {e}");
        }
        let engine = ENGINE.lock().await;
        if let Some(runtime) = &engine.runtime {
            if let Err(e) = crate::charging::finish_removing(&dir, runtime).await {
                log::warn!("the rest of the copy stays for now: {e}");
            }
        }
    }));
}

async fn hand_over(app: &AppHandle, runtime: Runtime) -> Result<(), String> {
    let plugin = app.holochain().map_err(|e| e.to_string())?;
    Box::pin(plugin.swap_runtime(runtime))
        .await
        .map_err(|e| e.to_string())
}
