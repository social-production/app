//! "Start when I turn on this computer" (ADR 0168): off until the person switches it on, and
//! kept by the computer itself (its list of programs to open), not by the app. Phones have none.

use tauri::AppHandle;

/// Whether the app opens with the computer; `None` where it can't (phones, or a computer that
/// won't say).
#[cfg(desktop)]
#[tauri::command]
pub fn start_with_computer(app: AppHandle) -> Option<bool> {
    use tauri_plugin_autostart::ManagerExt;
    app.autolaunch().is_enabled().ok()
}

#[cfg(desktop)]
#[tauri::command]
pub fn set_start_with_computer(app: AppHandle, on: bool) -> Result<(), String> {
    use tauri_plugin_autostart::ManagerExt;
    let list = app.autolaunch();
    let done = if on { list.enable() } else { list.disable() };
    done.map_err(|e| e.to_string())
}

#[cfg(mobile)]
#[tauri::command]
pub fn start_with_computer(_app: AppHandle) -> Option<bool> {
    None
}

#[cfg(mobile)]
#[tauri::command]
pub fn set_start_with_computer(_app: AppHandle, _on: bool) -> Result<(), String> {
    Err("Only the desktop app can start with the computer.".into())
}
