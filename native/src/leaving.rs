//! Signing out (ADR 0092): this device's copy of the account goes only once other nodes hold
//! every chain of the person up to its head. They are asked as a log-in would ask them
//! (`Runtime::restorable_chain_head`), so "saved" means the 24 words would bring it back now.
//! The person can still choose to leave with chains unsaved; the UI says what that costs.

use std::collections::HashMap;
use std::sync::{LazyLock, Mutex, PoisonError};
use std::time::Duration;

use futures::future::join_all;
use holochain::conductor::api::{AppInfo, CellInfo};
use holochain::prelude::{ActionHash, CellId, DisabledAppReason};
use holochain_types::app::AppStatus;
use tauri::{AppHandle, WebviewWindow};
use tauri_plugin_hc::{HolochainExt, Runtime};

use crate::account::{bind, find, text};

/// How long one chain's question to the network may take before it counts as not saved yet.
const ASK: Duration = Duration::from_secs(90);

/// The last head other nodes were seen to hold of each chain. Records aren't taken back, so a
/// chain that hasn't grown since isn't asked about again (each question fetches it whole).
static SAVED: LazyLock<Mutex<HashMap<CellId, ActionHash>>> = LazyLock::new(Mutex::default);

/// Chains only this device is known to hold in full.
#[derive(serde::Serialize, Debug, Default, PartialEq, Eq)]
pub struct Unsaved {
    /// The account itself: its people and commons networks.
    account: usize,
    /// Private chats and events, each a network of its own.
    private: usize,
}

/// What of the account other nodes don't hold yet.
#[tauri::command]
pub async fn account_unsaved(app: AppHandle) -> Result<Unsaved, String> {
    let runtime = app.holochain().map_err(text)?.try_runtime().map_err(text)?;
    match find(&runtime).await? {
        Some(info) => Ok(Box::pin(unsaved(&runtime, &info)).await),
        None => Ok(Unsaved::default()),
    }
}

/// Remove the account from this device and show sign-up / log-in. Unless `anyway`, it answers
/// `false` and changes nothing while a chain isn't saved elsewhere up to its head.
#[tauri::command]
pub async fn sign_out(app: AppHandle, window: WebviewWindow, anyway: bool) -> Result<bool, String> {
    let plugin = app.holochain().map_err(text)?;
    let runtime = plugin.try_runtime().map_err(text)?;
    let check = !anyway;
    if let Some(info) = find(&runtime).await? {
        if check && Box::pin(unsaved(&runtime, &info)).await != Unsaved::default() {
            return Ok(false);
        }
    }
    // The page can't write any more. What it wrote during the check still has to be saved.
    Box::pin(plugin.rebind_window(window.label(), None))
        .await
        .map_err(text)?;
    let Some(info) = find(&runtime).await? else {
        return Ok(true);
    };
    if check && !Box::pin(still_saved(&runtime, &info)).await {
        Box::pin(bind(&app, &window)).await?;
        return Ok(false);
    }
    // The ones kept after an update first, or the account would be carried over again from them.
    crate::migrating::remove_older(&runtime)
        .await
        .map_err(text)?;
    runtime
        .uninstall_app(info.installed_app_id)
        .await
        .map_err(text)?;
    crate::charging::signed_out(&app);
    crate::opening::account_shown(app)?;
    Ok(true)
}

/// Whether the app never held anything of its own: a log-in still waiting for its history (or
/// refused it), which signing out cancels (ADR 0128).
fn nothing_here(status: &AppStatus) -> bool {
    matches!(
        status,
        AppStatus::AwaitingRestore
            | AppStatus::AwaitingMemproofs
            | AppStatus::Unrecoverable(..)
            | AppStatus::Disabled(DisabledAppReason::NeverStarted)
    )
}

/// Each chain of the person, and whether it is a private network's.
fn chains(info: &AppInfo) -> Vec<(CellId, bool)> {
    if nothing_here(&info.status) {
        return Vec::new();
    }
    info.cell_info
        .values()
        .flatten()
        .filter_map(|cell| match cell {
            CellInfo::Provisioned(c) => Some((c.cell_id.clone(), false)),
            CellInfo::Cloned(c) => Some((c.cell_id.clone(), true)),
            CellInfo::Stem(_) => None,
        })
        .collect()
}

async fn unsaved(runtime: &Runtime, info: &AppInfo) -> Unsaved {
    let asked = chains(info).into_iter().map(|(cell, private)| async move {
        let saved = tokio::time::timeout(ASK, saved(runtime, &cell)).await;
        (private, matches!(saved, Ok(Ok(true))))
    });
    let mut out = Unsaved::default();
    for (private, saved) in join_all(asked).await {
        match (saved, private) {
            (true, _) => {}
            (false, true) => out.private += 1,
            (false, false) => out.account += 1,
        }
    }
    out
}

/// Whether other nodes hold `cell`'s chain up to its head. An error counts as "no".
async fn saved(runtime: &Runtime, cell: &CellId) -> Result<bool, String> {
    // The head first: an action written while the others are asked leaves the chain unsaved.
    let Some(head) = runtime.own_chain_head(cell).await.map_err(text)? else {
        return Ok(false);
    };
    if known(cell).as_ref() == Some(&head) {
        return Ok(true);
    }
    let held = runtime.restorable_chain_head(cell).await.map_err(text)?;
    if held.as_ref() != Some(&head) {
        return Ok(false);
    }
    SAVED
        .lock()
        .unwrap_or_else(PoisonError::into_inner)
        .insert(cell.clone(), head);
    Ok(true)
}

fn known(cell: &CellId) -> Option<ActionHash> {
    let saved = SAVED.lock().unwrap_or_else(PoisonError::into_inner);
    saved.get(cell).cloned()
}

/// Whether every chain, new ones included, still ends where it was seen saved.
async fn still_saved(runtime: &Runtime, info: &AppInfo) -> bool {
    for (cell, _) in chains(info) {
        let head = runtime.own_chain_head(&cell).await.ok().flatten();
        if head.is_none() || head != known(&cell) {
            return false;
        }
    }
    true
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_a_log_in_that_never_finished_leaves_without_asking() {
        assert!(nothing_here(&AppStatus::AwaitingRestore));
        assert!(nothing_here(&AppStatus::Disabled(
            DisabledAppReason::NeverStarted
        )));
        assert!(!nothing_here(&AppStatus::Enabled));
        assert!(!nothing_here(&AppStatus::Disabled(DisabledAppReason::User)));
    }
}
