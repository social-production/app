//! This device among the person's others (ADR 0175): joining with a code from one that is signed in,
//! signing a device off with the words, and keeping the letterbox key the others hand over.

use holo_hash::AgentPubKeyB64;
use holochain::prelude::AgentPubKey;
use tauri::{AppHandle, WebviewWindow};
use tauri_plugin_hc::HolochainExt;

use crate::account::{import, new_key, open, seed_bytes, text, Opened};

/// The key this device will write with, for its code: a signed-in device signs it a pass.
#[tauri::command]
pub async fn new_device_key(app: AppHandle) -> Result<String, String> {
    let runtime = app.holochain().map_err(text)?.try_runtime().map_err(text)?;
    Ok(AgentPubKeyB64::from(new_key(&runtime).await?).to_string())
}

/// Join as `device` with the pass the signed-in device made for it.
#[tauri::command]
pub async fn open_with_pass(
    app: AppHandle,
    window: WebviewWindow,
    device: String,
    joining: Vec<u8>,
) -> Result<Opened, String> {
    let person = account::person_in(&joining).ok_or("That code didn’t work. Try again.")?;
    let proof = account::proof_from(&joining);
    Box::pin(open(&app, &window, person, key(&device)?, proof)).await
}

/// Keep the letterbox key `seed` makes, handed over by another of the person's devices.
#[tauri::command]
pub async fn import_letterbox(app: AppHandle, seed: Vec<u8>) -> Result<(), String> {
    let runtime = app.holochain().map_err(text)?.try_runtime().map_err(text)?;
    import(&runtime, seed_bytes(seed)?).await?;
    Ok(())
}

/// A removal as the gateway's `/account/removal` answers it.
#[derive(serde::Serialize)]
pub struct Signed {
    person: String,
    signature: Vec<u8>,
    letterbox: NextLetterbox,
}

/// The letterbox the devices that stay share from now on.
#[derive(serde::Serialize)]
pub struct NextLetterbox {
    key: Vec<u8>,
    turn: u32,
    signature: Vec<u8>,
    seed: Vec<u8>,
}

/// Sign, with the person's words, that `device` no longer acts for them. `at` is in microseconds.
#[tauri::command]
pub fn sign_removal(
    seed: Vec<u8>,
    device: String,
    at: i64,
    keep: Vec<String>,
    turn: u32,
) -> Result<Signed, String> {
    let words = seed_bytes(seed)?;
    let keep = keep.iter().map(|k| key(k)).collect::<Result<Vec<_>, _>>()?;
    let signature = account::sign_removal(&words, &key(&device)?, at, &keep).map_err(text)?;
    let next = account::letterbox(&words, turn).map_err(text)?;
    Ok(Signed {
        person: AgentPubKeyB64::from(account::key_of(&words).map_err(text)?).to_string(),
        signature: signature.0.to_vec(),
        letterbox: NextLetterbox {
            key: next.key.get_raw_39().to_vec(),
            turn: next.turn,
            signature: next.signature.0.to_vec(),
            seed: account::letterbox_seed(&words, turn).to_vec(),
        },
    })
}

fn key(b64: &str) -> Result<AgentPubKey, String> {
    AgentPubKeyB64::from_b64_str(b64)
        .map(AgentPubKey::from)
        .map_err(|e| format!("{e:?}"))
}
