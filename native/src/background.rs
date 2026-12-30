//! Running without a window (ADR 0168). When the computer starts the app, it opens hidden with
//! an icon near the clock: "Open" shows the window, "Stop" quits, and closing the window goes
//! back to the icon. Started by hand, the app has no icon and closing the window quits, as
//! always. Only one copy runs: starting it again shows the window of the one already running.

use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::OnceLock;

use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Manager, RunEvent, WindowEvent, Wry};

/// What the computer passes when it starts the app (`startup.rs`).
const HIDDEN: &str = "--hidden";
const WINDOW: &str = "main";

/// The icon near the clock is there, so the app can run without a window.
static TRAY: AtomicBool = AtomicBool::new(false);
/// The window may open: started by hand, or someone asked for it.
static WANTED: AtomicBool = AtomicBool::new(false);
/// The node is starting, so a window can be opened.
static READY: AtomicBool = AtomicBool::new(false);
/// Left by a restart with the window open: the new process gets the same arguments (`--hidden`)
/// but the person is looking at the app, so it opens its window.
static MARKER: OnceLock<PathBuf> = OnceLock::new();

/// One running copy (first, so a second start leaves before opening any data), and the
/// computer's list of programs to open.
pub fn plugins(builder: tauri::Builder<Wry>) -> tauri::Builder<Wry> {
    // A test run (`SP_BOOTSTRAP_URL`) may start several apps with their own data folders.
    let builder = if std::env::var("SP_BOOTSTRAP_URL").is_ok() {
        builder
    } else {
        builder.plugin(tauri_plugin_single_instance::init(|app, args, _| {
            // The computer starting it again is nobody asking for a window.
            if !args.iter().any(|a| a == HIDDEN) {
                show(app);
            }
        }))
    };
    builder.plugin(tauri_plugin_autostart::Builder::new().arg(HIDDEN).build())
}

/// Decide whether this start is a hidden one. Without an icon there would be no way to open or
/// stop the app, so then it opens its window.
pub fn setup(app: &AppHandle, data_dir: &Path) {
    let marker = MARKER.get_or_init(|| data_dir.join("open-window"));
    let reopened = std::fs::remove_file(marker).is_ok();
    let by_computer = std::env::args().any(|a| a == HIDDEN);
    let tray = by_computer && make_tray(app);
    TRAY.store(tray, Ordering::SeqCst);
    if !tray || reopened {
        WANTED.store(true, Ordering::SeqCst);
    }
}

/// The node is starting: whether to open the window now.
pub fn ready() -> bool {
    READY.store(true, Ordering::SeqCst);
    WANTED.load(Ordering::SeqCst)
}

/// Linux loads its icon library while running and panics without it.
fn make_tray(app: &AppHandle) -> bool {
    let made = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| tray(app)));
    match made {
        Ok(Ok(())) => true,
        Ok(Err(e)) => {
            log::warn!("no icon near the clock: {e}");
            false
        }
        Err(_) => {
            log::warn!("no icon near the clock: its library is missing");
            false
        }
    }
}

fn tray(app: &AppHandle) -> tauri::Result<()> {
    let open = MenuItem::with_id(app, "open", "Open Social Production", true, None::<&str>)?;
    let stop = MenuItem::with_id(app, "stop", "Stop", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&open, &stop])?;
    let mut icon = TrayIconBuilder::with_id("background")
        .tooltip("Social Production")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "open" => show(app),
            "stop" => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                show(tray.app_handle());
            }
        });
    if let Some(image) = app.default_window_icon() {
        icon = icon.icon(image.clone());
    }
    icon.build(app)?;
    Ok(())
}

/// Bring the window up: the open one, or a new one once the node is starting.
fn show(app: &AppHandle) {
    if let Some(window) = app.get_webview_window(WINDOW) {
        let shown = window
            .show()
            .and_then(|()| window.unminimize())
            .and_then(|()| window.set_focus());
        if let Err(e) = shown {
            log::warn!("could not show the window: {e}");
        }
        return;
    }
    let first = !WANTED.swap(true, Ordering::SeqCst);
    if first && READY.load(Ordering::SeqCst) {
        crate::open_window(app.clone());
    }
}

pub fn on_event(app: &AppHandle, event: &RunEvent) {
    match event {
        // With the icon there, closing the window only puts it away.
        RunEvent::WindowEvent {
            label,
            event: WindowEvent::CloseRequested { api, .. },
            ..
        } if label == WINDOW && TRAY.load(Ordering::SeqCst) => {
            if let Some(window) = app.get_webview_window(WINDOW) {
                if window.hide().is_ok() {
                    api.prevent_close();
                }
            }
        }
        RunEvent::ExitRequested {
            code: Some(tauri::RESTART_EXIT_CODE),
            ..
        } => remember_window(app),
        #[cfg(target_os = "macos")]
        RunEvent::Reopen { .. } => show(app),
        _ => {}
    }
}

fn remember_window(app: &AppHandle) {
    let open = app
        .get_webview_window(WINDOW)
        .is_some_and(|w| w.is_visible().unwrap_or(false));
    if let (true, Some(marker)) = (open, MARKER.get()) {
        if let Err(e) = std::fs::write(marker, b"") {
            log::warn!("the window may stay hidden after this restart: {e}");
        }
    }
}
