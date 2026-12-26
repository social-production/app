//! An account being opened on this device (ADR 0187). From before it is installed until the page
//! has shown it, a file holds the person's key. A sign-up or log-in that failed half-way, also one
//! the phone cut off, then carries on with the same words, and makes room for other words. An
//! account that was ever shown has no such file, so nothing here can remove one in use.

use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};

use holo_hash::AgentPubKeyB64;
use holochain::prelude::AgentPubKey;
use tauri::{AppHandle, Manager};

use crate::account::text;

/// Set while an account is being created or restored (ADR 0128): nothing else may write to its
/// chain then, or a log-in could fork it (`nodes::start_light` waits).
pub static OPENING: AtomicBool = AtomicBool::new(false);

/// Holds `OPENING` for as long as an account is being opened, however that ends.
pub struct Opening;

impl Opening {
    pub fn start() -> Self {
        OPENING.store(true, Ordering::SeqCst);
        Self
    }
}

impl Drop for Opening {
    fn drop(&mut self) {
        OPENING.store(false, Ordering::SeqCst);
    }
}

/// What to do with the account a device already has, when one is asked for.
#[derive(Debug, PartialEq, Eq)]
pub enum Found {
    /// The same person's, half-made: finish it.
    CarryOn,
    /// Someone else's, half-made and never shown: it makes room.
    Replace,
    /// In use on this device.
    InUse,
}

pub fn judge(half_made: Option<&str>, asked: &AgentPubKey) -> Found {
    match half_made {
        Some(person) if person == name(asked) => Found::CarryOn,
        Some(_) => Found::Replace,
        None => Found::InUse,
    }
}

fn name(person: &AgentPubKey) -> String {
    AgentPubKeyB64::from(person.clone()).to_string()
}

fn file(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(text)?;
    Ok(dir.join("holochain").join("opening"))
}

/// The person whose account was begun here and never shown.
pub fn half_made(app: &AppHandle) -> Result<Option<String>, String> {
    read(&file(app)?)
}

fn read(file: &Path) -> Result<Option<String>, String> {
    match std::fs::read_to_string(file) {
        Ok(person) => Ok(Some(person)),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(None),
        Err(e) => Err(text(e)),
    }
}

/// Written before the account is installed: a phone can close the app at any moment.
pub fn begin(app: &AppHandle, person: &AgentPubKey) -> Result<(), String> {
    std::fs::write(file(app)?, name(person)).map_err(text)
}

/// The page shows the account: from now on only signing out removes it.
#[tauri::command]
pub fn account_shown(app: AppHandle) -> Result<(), String> {
    match std::fs::remove_file(file(&app)?) {
        Err(e) if e.kind() != std::io::ErrorKind::NotFound => Err(text(e)),
        _ => Ok(()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_a_half_made_account_makes_room() {
        let (asked, other) = (
            AgentPubKey::from_raw_32(vec![1; 32]),
            AgentPubKey::from_raw_32(vec![2; 32]),
        );
        assert_eq!(judge(None, &asked), Found::InUse);
        assert_eq!(judge(Some(&name(&asked)), &asked), Found::CarryOn);
        assert_eq!(judge(Some(&name(&other)), &asked), Found::Replace);
    }

    #[test]
    fn no_file_means_nothing_half_made() {
        let none = std::env::temp_dir().join("sp-no-such-opening");
        assert_eq!(read(&none), Ok(None));
    }
}
