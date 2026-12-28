//! `POST /call/relay`: a pass for one call to have its sound passed on by this node (ADR 0201), for
//! when the two phones can't reach each other. Each side asks for its own, with the call's id, which
//! only the two of them know: a pass opens only that call's room.

use std::time::Duration;

use axum::extract::State;
use axum::http::{HeaderMap, StatusCode};
use axum::Json;
use serde::{Deserialize, Serialize};

use super::{client_ip, ApiError, ApiResult, AppState};

/// Long enough for a long call: browsers show the pass again to stay.
const LASTS: Duration = Duration::from_hours(4);

#[derive(Deserialize, Debug)]
pub struct Ask {
    call: String,
}

/// One of a browser's `iceServers`.
#[derive(Serialize, Debug)]
pub struct Answer {
    urls: [String; 1],
    username: String,
    credential: String,
}

pub async fn pass(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(ask): Json<Ask>,
) -> ApiResult<Answer> {
    let Some((address, relay)) = state.config.call_relay.as_ref().zip(state.call_relay) else {
        return Err(ApiError(
            StatusCode::NOT_FOUND,
            "This node passes no calls on.".into(),
        ));
    };
    // Many phones share one address on a mobile network, so this is only against a flood.
    if !state.call_relay_limit.allow(&client_ip(&headers)) {
        return Err(ApiError(
            StatusCode::TOO_MANY_REQUESTS,
            "Too many calls from this address today.".into(),
        ));
    }
    let pass = relay
        .passes
        .write(&ask.call, LASTS)
        .ok_or_else(|| ApiError::bad_request("the call's id is letters, digits and dashes"))?;
    Ok(Json(Answer {
        urls: [format!("turn:{address}?transport=tcp")],
        username: pass.username,
        credential: pass.credential,
    }))
}
