//! Linking a device with a QR code or three words (ADR 0145, `auth::linkcodes`).
//!
//! * `POST /account/link/wait {signingKey, device}` → `{code, poll}`: a signed-out browser
//!   shows the code and polls.
//! * `POST /account/link/key {agent}` → `{code}`: a device shows its public key as a code.
//! * `POST /account/link/peek {code}` → what the code stands for, before confirming.
//! * `POST /account/link/approve {code, signingKey, deviceSecret}`: a signed-in device of a
//!   hosted account signs the waiting browser in as that account.
//! * `POST /account/link/collect {poll}` → the waiting browser's session once approved.
//!
//! The waiting browser signs in to the same hosted agent, as a phrase log-in would (ADR 0128),
//! so nothing forks. Codes are guessable only by brute force, and that is rate limited.

use axum::extract::State;
use axum::http::{HeaderMap, StatusCode};
use axum::Json;
use holo_hash::AgentPubKeyB64;
use holochain::prelude::AgentPubKey;
use serde::{Deserialize, Serialize};

use super::account::{session, SessionResponse};
use super::{client_ip, ApiError, ApiResult, AppState};
use crate::auth::linkcodes::{Collect, Peek};

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WaitRequest {
    signing_key: Vec<u8>,
    device: String,
}

#[derive(Serialize)]
pub struct Waiting {
    code: String,
    poll: String,
}

#[derive(Deserialize)]
pub struct KeyRequest {
    agent: String,
}

#[derive(Serialize)]
pub struct Code {
    code: String,
}

#[derive(Deserialize)]
pub struct PeekRequest {
    code: String,
}

#[derive(Serialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum Peeked {
    Session { device: String },
    Key { agent: String },
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ApproveRequest {
    code: String,
    signing_key: Vec<u8>,
    device_secret: Vec<u8>,
}

#[derive(Deserialize)]
pub struct CollectRequest {
    poll: String,
}

#[derive(Serialize)]
#[serde(untagged)]
pub enum Collected {
    Waiting { pending: bool },
    Session(SessionResponse),
}

fn limit(state: &AppState, headers: &HeaderMap) -> Result<(), ApiError> {
    if state.signin_limit.allow(&client_ip(headers)) {
        Ok(())
    } else {
        Err(ApiError(
            StatusCode::TOO_MANY_REQUESTS,
            "Too many tries from this network today.".into(),
        ))
    }
}

fn expired() -> ApiError {
    ApiError(
        StatusCode::GONE,
        "That code has expired or was already used. Ask for a new one.".into(),
    )
}

pub async fn wait(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<WaitRequest>,
) -> ApiResult<Waiting> {
    limit(&state, &headers)?;
    AgentPubKey::try_from_raw_39(req.signing_key.clone())
        .map_err(|_| ApiError::bad_request("signingKey must be 39 bytes"))?;
    let (code, poll) = state.links.wait(req.signing_key, req.device.trim());
    Ok(Json(Waiting { code, poll }))
}

pub async fn key(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<KeyRequest>,
) -> ApiResult<Code> {
    limit(&state, &headers)?;
    AgentPubKeyB64::from_b64_str(&req.agent)
        .map_err(|_| ApiError::bad_request("Not an agent key."))?;
    Ok(Json(Code {
        code: state.links.publish(&req.agent),
    }))
}

pub async fn peek(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<PeekRequest>,
) -> ApiResult<Peeked> {
    limit(&state, &headers)?;
    match state.links.peek(&req.code).ok_or_else(expired)? {
        Peek::Session { device } => Ok(Json(Peeked::Session { device })),
        Peek::Key { agent } => Ok(Json(Peeked::Key { agent })),
    }
}

pub async fn approve(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<ApproveRequest>,
) -> Result<StatusCode, ApiError> {
    limit(&state, &headers)?;
    let denied = || {
        ApiError(
            StatusCode::UNAUTHORIZED,
            "Please sign in again first.".into(),
        )
    };
    let key = AgentPubKey::try_from_raw_39(req.signing_key).map_err(|_| denied())?;
    let key = AgentPubKeyB64::from(key).to_string();
    let agent = state
        .store
        .agent_for_device(&key, &req.device_secret)
        .await?
        .ok_or_else(denied)?;
    if state.links.approve(&req.code, &agent) {
        Ok(StatusCode::NO_CONTENT)
    } else {
        Err(expired())
    }
}

pub async fn collect(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<CollectRequest>,
) -> ApiResult<Collected> {
    match state.links.collect(&req.poll) {
        Collect::Pending => Ok(Json(Collected::Waiting { pending: true })),
        Collect::Gone => Err(expired()),
        Collect::Ready { signing_key, agent } => {
            let Json(opened) =
                Box::pin(session(&state, &headers, &agent, &signing_key, false)).await?;
            Ok(Json(Collected::Session(opened)))
        }
    }
}
