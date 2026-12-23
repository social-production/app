//! Adding a device with a QR code or three words (ADR 0145, 0175, `auth::linkcodes`).
//!
//! * `POST /account/link/wait {device, signingKey | key}` → `{code, poll}`: a signed-out browser
//!   (`signingKey`) or app (`key`) shows the code and polls.
//! * `POST /account/link/peek {code}` → what waits under the code, before confirming.
//! * `POST /account/link/host {person}` → `{key}`: the key this server writes with for them, for an
//!   app that lets a browser in to sign the pass of.
//! * `POST /account/link/approve`: a browser signed in here lets another in with its session
//!   (`{code, signingKey, deviceSecret}`); anything else sends the pass it signed (`{code, parcel}`).
//! * `POST /account/link/collect {poll}` → the browser's session, or the app's parcel.
//!
//! Codes are guessable only by brute force, and that is rate limited.

use axum::extract::State;
use axum::http::{HeaderMap, StatusCode};
use axum::Json;
use holo_hash::AgentPubKeyB64;
use holochain::prelude::{AgentPubKey, Signature};
use serde::{Deserialize, Serialize};

use super::account::{session, SessionResponse};
use super::{client_ip, ApiError, ApiResult, AppState};
use crate::auth::linkcodes::{Approval, Collect, Waiting as Waiter};
use crate::node::Start;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WaitRequest {
    signing_key: Option<Vec<u8>>,
    key: Option<String>,
    device: String,
}

#[derive(Serialize)]
pub struct Waiting {
    code: String,
    poll: String,
}

#[derive(Deserialize)]
pub struct HostRequest {
    person: String,
}

#[derive(Serialize)]
pub struct Host {
    key: String,
}

#[derive(Deserialize)]
pub struct PeekRequest {
    code: String,
}

#[derive(Serialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum Peeked {
    Browser { device: String },
    App { device: String, key: String },
}

/// What a signed-in device made for the new one (the health zome's `Parcel`).
#[derive(Deserialize)]
pub struct Parcel {
    joining: Vec<u8>,
    letterbox: Vec<u8>,
    signature: Vec<u8>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ApproveRequest {
    code: String,
    signing_key: Option<Vec<u8>>,
    device_secret: Option<Vec<u8>>,
    parcel: Option<Parcel>,
}

#[derive(Deserialize)]
pub struct CollectRequest {
    poll: String,
}

#[derive(Serialize)]
#[serde(untagged)]
pub enum Collected {
    Waiting {
        pending: bool,
    },
    Session {
        #[serde(flatten)]
        session: SessionResponse,
        letterbox: Vec<u8>,
    },
    Parcel {
        joining: Vec<u8>,
        letterbox: Vec<u8>,
    },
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

fn denied() -> ApiError {
    ApiError(
        StatusCode::UNAUTHORIZED,
        "Please sign in again first.".into(),
    )
}

pub(super) fn agent_key(b64: &str) -> Result<AgentPubKey, ApiError> {
    AgentPubKeyB64::from_b64_str(b64)
        .map(Into::into)
        .map_err(|_| ApiError::bad_request("Not an agent key."))
}

pub async fn wait(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<WaitRequest>,
) -> ApiResult<Waiting> {
    limit(&state, &headers)?;
    let waiter = match (req.signing_key, req.key) {
        (Some(key), None) => {
            AgentPubKey::try_from_raw_39(key.clone())
                .map_err(|_| ApiError::bad_request("signingKey must be 39 bytes"))?;
            Waiter::Browser(key)
        }
        (None, Some(key)) => {
            agent_key(&key)?;
            Waiter::App(key)
        }
        _ => return Err(ApiError::bad_request("Send signingKey or key.")),
    };
    let (code, poll) = state.links.wait(waiter, req.device.trim());
    Ok(Json(Waiting { code, poll }))
}

pub async fn host(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<HostRequest>,
) -> ApiResult<Host> {
    limit(&state, &headers)?;
    let person = agent_key(&req.person)?;
    let key = Box::pin(state.node.device_key(&person, &state.config.happ_path)).await?;
    Ok(Json(Host {
        key: AgentPubKeyB64::from(key).to_string(),
    }))
}

pub async fn peek(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<PeekRequest>,
) -> ApiResult<Peeked> {
    limit(&state, &headers)?;
    let (waiter, device) = state.links.peek(&req.code).ok_or_else(expired)?;
    Ok(Json(match waiter {
        Waiter::Browser(_) => Peeked::Browser { device },
        Waiter::App(key) => Peeked::App { device, key },
    }))
}

pub async fn approve(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<ApproveRequest>,
) -> Result<StatusCode, ApiError> {
    limit(&state, &headers)?;
    let (waiter, _) = state.links.peek(&req.code).ok_or_else(expired)?;
    let approval = match (waiter, req.parcel) {
        // The app checks its own pass as it joins.
        (Waiter::App(_), Some(parcel)) => Approval {
            person: String::new(),
            joining: parcel.joining,
            letterbox: parcel.letterbox,
        },
        (Waiter::App(_), None) => return Err(ApiError::bad_request("Send the parcel.")),
        (Waiter::Browser(_), Some(parcel)) => by_parcel(&state, &req.code, parcel).await?,
        (Waiter::Browser(_), None) => {
            let key = req.signing_key.ok_or_else(denied)?;
            let key = AgentPubKey::try_from_raw_39(key).map_err(|_| denied())?;
            let person = state
                .store
                .agent_for_device(
                    &AgentPubKeyB64::from(key).to_string(),
                    &req.device_secret.unwrap_or_default(),
                )
                .await?
                .ok_or_else(denied)?;
            Approval {
                person,
                ..Approval::default()
            }
        }
    };
    if state.links.approve(&req.code, approval) {
        Ok(StatusCode::NO_CONTENT)
    } else {
        Err(expired())
    }
}

/// A browser let in by a device this server doesn't host: whoever signed must be one of that
/// person's devices, for this very code, and not taken away since.
async fn by_parcel(state: &AppState, code: &str, parcel: Parcel) -> Result<Approval, ApiError> {
    let signature = <[u8; 64]>::try_from(parcel.signature.as_slice())
        .map(Signature)
        .map_err(|_| denied())?;
    let person = account::person_in(&parcel.joining).ok_or_else(denied)?;
    let happ = &state.config.happ_path;
    let host = Box::pin(state.node.device_key(&person, happ)).await?;
    let code = crate::auth::linkcodes::normalize(code);
    let found = account::let_in(&parcel.joining, &host, &code, &signature).ok_or_else(denied)?;
    let gone = Box::pin(state.node.removed(&person, happ)).await?;
    if found.via.iter().any(|d| gone.contains(d)) {
        return Err(denied());
    }
    Ok(Approval {
        person: AgentPubKeyB64::from(person).to_string(),
        joining: parcel.joining,
        letterbox: parcel.letterbox,
    })
}

pub async fn collect(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<CollectRequest>,
) -> ApiResult<Collected> {
    match state.links.collect(&req.poll) {
        Collect::Pending => Ok(Json(Collected::Waiting { pending: true })),
        Collect::Gone => Err(expired()),
        Collect::Ready(Waiter::App(_), sent) => Ok(Json(Collected::Parcel {
            joining: sent.joining,
            letterbox: sent.letterbox,
        })),
        Collect::Ready(Waiter::Browser(signing_key), sent) => {
            if !state.store.person_exists(&sent.person).await?
                && !state.signup_limit.allow(&client_ip(&headers))
            {
                return Err(ApiError(
                    StatusCode::TOO_MANY_REQUESTS,
                    "Too many sign-ups from this network today.".into(),
                ));
            }
            let start = (!sent.joining.is_empty()).then_some(Start::Pass(sent.joining));
            let Json(session) = Box::pin(session(
                &state,
                &headers,
                &sent.person,
                &signing_key,
                start.as_ref(),
            ))
            .await?;
            Ok(Json(Collected::Session {
                session,
                letterbox: sent.letterbox,
            }))
        }
    }
}
