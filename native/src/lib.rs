//! Native app (ADR 0021): this device runs its own Holochain node through Holochain's
//! official Tauri runtime. The UI connects over Tauri IPC (`__HC_TAURI_HOLOCHAIN__`),
//! so no websocket or admin port is opened. Same UI build as the browser PWA.

mod account;
mod announced;
mod archivist;
mod ask;
#[cfg(desktop)]
mod background;
mod call_doors;
mod call_engine;
#[cfg(desktop)]
mod call_relay_host;
mod call_relaying;
mod carrying;
mod charging;
mod clones;
mod compiling;
mod coordinators;
mod devices;
mod downloads;
mod engine;
mod feed;
mod helping;
mod keystore;
mod leaving;
mod migrating;
mod network;
mod nodes;
mod opening;
mod pay;
mod places;
mod push_relay;
#[cfg(desktop)]
mod push_relay_host;
mod reach;
mod ready_zomes;
mod relay;
mod servers;
mod startup;
mod steps;
mod storage;
mod stripe;
mod update;

use std::path::PathBuf;

use tauri::{AppHandle, Listener, Manager};
use tauri_plugin_hc::{
    HolochainExt, HolochainPluginConfig, NetworkConfig, SharedLockedArray, WindowOptions,
    EVENT_READY, EVENT_SETUP_FAILED,
};

/// The hApp is compiled in, so the app needs no download (build it first: scripts/build-happ.sh).
// A static, not a const: a const is copied into each part of the program that uses it, and the
// Android app grew by 16 MB a copy (three of them on 26 Dec 2026).
static HAPP: &[u8] = include_bytes!("../../happ/social_production.happ");

/// Warnings from everything, and this app's own notes.
fn logging<R: tauri::Runtime>() -> tauri::plugin::TauriPlugin<R> {
    tauri_plugin_log::Builder::default()
        // The usual 40 KB lost how a start went within the first minute.
        .max_file_size(500_000)
        .level(log::LevelFilter::Warn)
        .level_for("native_lib", log::LevelFilter::Info)
        // The conductor's own steps as it starts (steps.rs).
        .level_for("holochain::conductor::conductor", log::LevelFilter::Info)
        // The zomes somebody waited for (ADR 0208).
        .level_for(
            "holochain::core::ribosome::real_ribosome::module_cache",
            log::LevelFilter::Info,
        )
        .build()
}

/// Start the app.
///
/// # Panics
/// If Tauri cannot start (no display, broken bundle): there is nothing to fall back to.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    steps::begin();
    ready_zomes::offer();
    plugins(tauri::Builder::default())
        .invoke_handler(tauri::generate_handler![
            account::account_state,
            account::account_key,
            devices::sign_removal,
            devices::new_device_key,
            devices::open_with_pass,
            devices::import_letterbox,
            account::open_account,
            announced::remember_servers,
            call_engine::call_engine,
            call_doors::close_call_doors,
            call_doors::open_call_doors,
            call_relaying::call_relay_state,
            call_relaying::set_call_relay,
            charging::charging_help,
            charging::remove_network_copy,
            downloads::save_to_downloads,
            feed::feed_index,
            helping::help_network_state,
            helping::set_help_network,
            leaving::account_unsaved,
            leaving::sign_out,
            nodes::device_storage,
            nodes::set_device_storage,
            opening::account_shown,
            pay::open_payment,
            places::locations,
            push_relay::apply_push_relay,
            push_relay::push_relay_state,
            push_relay::set_push_relay_keys,
            reach::test_reach,
            servers::network_servers,
            servers::reset_network_servers,
            startup::set_start_with_computer,
            startup::start_with_computer,
            stripe::stripe_paid,
            update::check_update,
            update::install_update,
        ])
        .on_page_load(call_engine::page_loads)
        .setup(|app| {
            steps::reached("the window system runs");
            app.handle().listen(EVENT_SETUP_FAILED, |event| {
                log::error!("holochain setup failed: {}", event.payload());
                steps::failed(event.payload());
            });
            start(app.handle())
        })
        .build(tauri::generate_context!())
        .expect("failed to run the Social Production app")
        .run(|app, event| {
            #[cfg(desktop)]
            background::on_event(app, &event);
            if matches!(event, tauri::RunEvent::Exit) {
                network::leave(app);
            }
        });
}

/// Start the device's node, and open the window beside it: the page loads while the node starts, and
/// its first question waits for the node (`account::account_state`).
fn start(app: &AppHandle) -> Result<(), Box<dyn std::error::Error>> {
    let data_dir = app.path().app_data_dir()?.join("holochain");
    std::fs::create_dir_all(&data_dir)?;
    #[cfg(desktop)]
    background::setup(app, &data_dir);
    let index = storage::mode(&data_dir).runs_index();
    let handle = app.clone();
    app.listen(EVENT_READY, move |_| {
        steps::reached("the node runs");
        network::log_stats(handle.clone());
        compiling::start(handle.clone());
        #[cfg(desktop)]
        call_relaying::start(handle.clone());
        if index {
            feed::start(handle.clone());
        } else {
            nodes::start_light(handle.clone());
        }
    });

    let passphrase = keystore::passphrase(&data_dir)?;
    app.manage(servers::managed_path(&data_dir));
    // Its real network follows in `start_node`; this one is never used.
    let unused = HolochainPluginConfig::new(data_dir.clone(), NetworkConfig::default());
    app.plugin(tauri_plugin_hc::init_deferred(unused))?;
    start_node(app.clone(), data_dir, passphrase);
    #[cfg(desktop)]
    if !background::ready() {
        return Ok(());
    }
    open_window(app.clone());
    Ok(())
}

/// Pick a server and start the node with it, on a thread of its own: asking the servers takes a
/// second far away from them, and the window must not wait for that.
fn start_node(app: AppHandle, data_dir: PathBuf, passphrase: SharedLockedArray) {
    std::thread::spawn(move || {
        let own = helping::start(&data_dir);
        let server = servers::choose(&data_dir, own);
        steps::reached("a server was chosen");
        let config = HolochainPluginConfig::new(data_dir, network::config(&server));
        // On Android a job may have started the node already (ADR 0183).
        if cfg!(target_os = "android") {
            return engine::start_for_window(&app, passphrase, config);
        }
        tauri::async_runtime::block_on(Box::pin(async {
            match app.holochain() {
                // It says itself when it can't start (`EVENT_SETUP_FAILED`).
                Ok(plugin) => {
                    let _ = plugin.start_with_config(passphrase, config).await;
                }
                Err(e) => steps::failed(&e.to_string()),
            }
        }));
    });
}

/// The plugins every build has, plus the self-updater on desktops only: phones get updates
/// from their store (ADR 0143).
fn plugins(builder: tauri::Builder<tauri::Wry>) -> tauri::Builder<tauri::Wry> {
    #[cfg(desktop)]
    let builder = background::plugins(builder.plugin(tauri_plugin_updater::Builder::new().build()));
    builder
        .plugin(logging())
        .plugin(tauri_plugin_notification::init())
        // The page asks for each link itself (lib/holo/outside.ts), also for `geo:` ones.
        .plugin(
            tauri_plugin_opener::Builder::new()
                .open_js_links_on_click(false)
                .build(),
        )
}

fn open_window(handle: AppHandle) {
    tauri::async_runtime::spawn(async move {
        if let Err(e) = Box::pin(open_main_window(handle)).await {
            log::error!("failed to open main window: {e}");
        }
    });
}

/// Open the UI. The window starts unbound: the UI asks `account_state`, which binds it to
/// the person's app if this device has one, or shows sign-up / log-in (ADR 0090).
async fn open_main_window(handle: AppHandle) -> Result<(), Box<dyn std::error::Error>> {
    let plugin = handle.holochain()?;
    let options = WindowOptions {
        title: Some("Social Production".into()),
        // `tauri://localhost` alone has an empty path, which the UI took for no page at all.
        url: Some(tauri::WebviewUrl::App("/".into())),
    };
    Box::pin(plugin.main_window_builder("main", None, options))
        .await?
        .build()?;
    steps::reached("the window is open");
    Ok(())
}
