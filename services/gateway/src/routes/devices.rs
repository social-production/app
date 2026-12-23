//! A person's devices, for Settings › Devices (ADR 0175). Taking one away takes the 24 words. A
//! browser can't sign with them itself, so it asks here, as it does to log in; the words are used
//! once and not kept. The browsers signed in to a hosted account share this server's one device,
//! so they are listed and signed out here.

use axum::extract::State;
use axum::http::{HeaderMap, StatusCode};
use axum::Json;
use holo_hash::AgentPubKeyB64;
use holochain::prelude::AgentPubKey;
use serde::{Deserialize, Serialize};

use super::link::agent_key;
use super::{client_ip, ApiError, ApiResult, AppState};

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RemovalRequest {
    seed: Vec<u8>,
    device: String,
    /// Microseconds.
    at: i64,
    keep: Vec<String>,
    /// The person's next letterbox (`pass_proof::Letterbox::turn`).
    turn: u32,
}

#[derive(Serialize)]
pub struct Signed {
    /// Whose words they are, for the page to check they are its own person's.
    person: String,
    signature: Vec<u8>,
    /// The letterbox the devices that stay share from now on.
    letterbox: NextLetterbox,
}

#[derive(Serialize)]
pub struct NextLetterbox {
    key: Vec<u8>,
    turn: u32,
    signature: Vec<u8>,
    seed: Vec<u8>,
}

fn seed_of(bytes: &[u8]) -> Result<account::Seed, ApiError> {
    bytes
        .try_into()
        .map_err(|_| ApiError::bad_request("A recovery seed is exactly 32 bytes."))
}

pub async fn sign(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<RemovalRequest>,
) -> ApiResult<Signed> {
    if !state.signin_limit.allow(&client_ip(&headers)) {
        return Err(ApiError(
            StatusCode::TOO_MANY_REQUESTS,
            "Too many sign-in attempts from this network today.".into(),
        ));
    }
    let seed = seed_of(&req.seed)?;
    let keep = req
        .keep
        .iter()
        .map(|k| agent_key(k))
        .collect::<Result<Vec<_>, _>>()?;
    let signature = account::sign_removal(&seed, &agent_key(&req.device)?, req.at, &keep)?;
    let next = account::letterbox(&seed, req.turn)?;
    Ok(Json(Signed {
        person: AgentPubKeyB64::from(account::key_of(&seed)?).to_string(),
        signature: signature.0.to_vec(),
        letterbox: NextLetterbox {
            key: next.key.get_raw_39().to_vec(),
            turn: next.turn,
            signature: next.signature.0.to_vec(),
            seed: account::letterbox_seed(&seed, req.turn).to_vec(),
        },
    }))
}

/// A browser proving it is signed in here.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SignedIn {
    signing_key: Vec<u8>,
    device_secret: Vec<u8>,
}

/// Whose browser it is, and its key.
async fn whose(state: &AppState, who: SignedIn) -> Result<(String, String), ApiError> {
    let gone = || ApiError(StatusCode::UNAUTHORIZED, "Please sign in again.".into());
    let key = AgentPubKey::try_from_raw_39(who.signing_key).map_err(|_| gone())?;
    let key = AgentPubKeyB64::from(key).to_string();
    let person = state
        .store
        .agent_for_device(&key, &who.device_secret)
        .await?
        .ok_or_else(gone)?;
    Ok((person, key))
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BrowserView {
    key: String,
    user_agent: String,
    /// Unix seconds.
    seen: i64,
    this: bool,
}

pub async fn browsers(
    State(state): State<AppState>,
    Json(who): Json<SignedIn>,
) -> ApiResult<Vec<BrowserView>> {
    let (person, key) = whose(&state, who).await?;
    let found = state.store.browsers(&person).await?;
    Ok(Json(
        found
            .into_iter()
            .map(|b| BrowserView {
                this: b.key == key,
                key: b.key,
                user_agent: b.user_agent,
                seen: b.seen,
            })
            .collect(),
    ))
}

#[derive(Deserialize)]
pub struct ForgetRequest {
    #[serde(flatten)]
    who: SignedIn,
    /// The browser to sign out.
    browser: String,
    /// The person's words, for another browser than the one asking.
    seed: Option<Vec<u8>>,
}

/// Sign a browser out here for good.
pub async fn forget(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<ForgetRequest>,
) -> Result<StatusCode, ApiError> {
    let (person, key) = whose(&state, req.who).await?;
    if req.browser != key {
        if !state.signin_limit.allow(&client_ip(&headers)) {
            return Err(ApiError(
                StatusCode::TOO_MANY_REQUESTS,
                "Too many sign-in attempts from this network today.".into(),
            ));
        }
        let words = account::key_of(&seed_of(&req.seed.unwrap_or_default())?)?;
        if AgentPubKeyB64::from(words).to_string() != person {
            return Err(ApiError(StatusCode::FORBIDDEN, WRONG_WORDS.into()));
        }
    }
    state.store.forget_browser(&person, &req.browser).await?;
    Ok(StatusCode::NO_CONTENT)
}

const WRONG_WORDS: &str = "Those aren’t this account’s 24 words.";

#[derive(Deserialize)]
pub struct LetterboxRequest {
    #[serde(flatten)]
    who: SignedIn,
    seed: Vec<u8>,
}

/// Keep a letterbox's key for a hosted account, which one of its other devices handed over.
pub async fn letterbox(
    State(state): State<AppState>,
    Json(req): Json<LetterboxRequest>,
) -> Result<StatusCode, ApiError> {
    whose(&state, req.who).await?;
    state.node.import_seed(&seed_of(&req.seed)?).await?;
    Ok(StatusCode::NO_CONTENT)
}
