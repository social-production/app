//! `/session/alive` (ADR 0149): an open page says so every few minutes, and again when it comes
//! back to the front. That keeps the person's hosted app awake, or wakes it if it slept.
//! Knowing a public signing key only lets someone keep an account awake, which costs the seed
//! a little and the person nothing.

use axum::extract::State;
use axum::http::StatusCode;
use axum::Json;
use holo_hash::{AgentPubKeyB64, HoloHashB64};
use holochain::prelude::AgentPubKey;
use serde::{Deserialize, Serialize};

use super::{ApiError, ApiResult, AppState};
use crate::node::app_id;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AliveRequest {
    signing_key: Vec<u8>,
}

#[derive(Serialize)]
pub struct Alive {
    /// The app was asleep and has just started again: calls made meanwhile may have failed.
    woke: bool,
}

pub async fn alive(
    State(state): State<AppState>,
    Json(req): Json<AliveRequest>,
) -> ApiResult<Alive> {
    let gone = || ApiError(StatusCode::UNAUTHORIZED, "Please sign in again.".into());
    let signing_key = AgentPubKey::try_from_raw_39(req.signing_key).map_err(|_| gone())?;
    let key_b64 = AgentPubKeyB64::from(signing_key).to_string();
    let agent = state
        .store
        .agent_for_signing_key(&key_b64)
        .await?
        .ok_or_else(gone)?;
    let agent_key: AgentPubKey = HoloHashB64::from_b64_str(&agent)
        .map(Into::into)
        .map_err(|e| anyhow::anyhow!("stored agent key: {e}"))?;
    state.store.touch(&agent).await?;
    let id = app_id(&agent_key, &state.node.happ_version);
    let woke = Box::pin(state.node.wake(&id)).await?;
    Ok(Json(Alive { woke }))
}
