//! HTTP API of the gateway. Every successful sign-in ends in a [`account::SessionResponse`]
//! the browser uses to open its app websocket (docs/IDENTITY.md).

pub mod account;
mod awake;
mod heap;
pub mod index;
pub mod link;
mod links;
mod locations;
mod map;
mod maps;
pub mod passkey;
pub mod plain_json;
pub mod public;
mod reach;
mod region;
pub mod retire;
pub mod session;
mod web_push;
pub mod ws_proxy;

use std::sync::Arc;

use axum::http::{HeaderMap, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::routing::{get, post};
use axum::{extract::State, Json, Router};
use tower_http::cors::CorsLayer;

use crate::auth::{passkeys::Passkeys, pow::Pow, ratelimit::SignupLimit};
use crate::{config::Config, node::Node, store::Store};

#[derive(Clone, Debug)]
pub struct AppState {
    pub config: Arc<Config>,
    pub node: Node,
    /// Geocoding for the place picker (ADR 0079).
    pub geo: Arc<geo::Geo>,
    pub store: Store,
    pub passkeys: Arc<Passkeys>,
    pub pow: Arc<Pow>,
    pub signup_limit: Arc<SignupLimit>,
    pub signin_limit: Arc<SignupLimit>,
    /// Guest reads (`/public/read`) per IP per day.
    pub read_limit: Arc<SignupLimit>,
    /// Reach tests (`/reach`) per IP per day.
    pub reach_limit: Arc<SignupLimit>,
    /// Web Push to the browsers of hosted agents (ADR 0108).
    pub pusher: Arc<::push::Pusher>,
    /// Whose signals the seed node hears for push (ADR 0108).
    pub listeners: crate::notices::Listeners,
    /// Codes for linking a device by QR or three words (ADR 0145).
    pub links: Arc<crate::auth::linkcodes::LinkCodes>,
    /// When this process started (`/readyz` uptime).
    pub started: std::time::Instant,
}

pub fn router(state: AppState) -> Router {
    Router::new()
        .route("/healthz", get(|| async { "ok" }))
        .route("/readyz", get(readyz))
        .route("/founding-key", get(founding_key))
        .route("/account/pow", post(account::pow))
        .route("/account/open", post(account::open))
        .route("/account/passkey/start", post(passkey::add_start))
        .route("/account/passkey/finish", post(passkey::add_finish))
        .route("/account/login/start", post(account::login_start))
        .route("/account/login/finish", post(account::login_finish))
        .route("/account/retire", post(retire::retire))
        .route("/account/known", get(account::known))
        .route("/account/link/wait", post(link::wait))
        .route("/account/link/key", post(link::key))
        .route("/account/link/peek", post(link::peek))
        .route("/account/link/approve", post(link::approve))
        .route("/account/link/collect", post(link::collect))
        .route("/session/resume", post(session::resume))
        .route("/session/alive", post(awake::alive))
        .route("/session/cells", post(session::cells))
        .route("/push/key", get(web_push::key))
        .route("/push/subscribe", post(web_push::subscribe))
        .route("/push/unsubscribe", post(web_push::unsubscribe))
        .route("/index/projects", get(index::projects))
        .route("/index/people", get(index::people))
        .route("/index/paused", get(index::paused))
        .route("/index/scopes", get(index::scopes))
        .route("/index/map-markers", get(map::map_markers))
        .route("/index/links", get(links::links))
        .route("/index/region", get(region::region))
        .route("/index/network", get(index::network))
        .route("/public/read", post(public::read))
        .route("/reach", post(reach::reach))
        .route("/locations/search", get(locations::search))
        .route("/locations/reverse", get(locations::reverse))
        .route("/locations/ip-hint", get(locations::ip_hint))
        .route("/ws", get(ws_proxy::upgrade))
        // The UI is served from another origin (ui service, dev server).
        // A browser may remember that for a day (each caps it itself) instead of asking before
        // every call after a few seconds (ADR 0173).
        .layer(CorsLayer::permissive().max_age(std::time::Duration::from_hours(24)))
        .with_state(state)
}

/// The seed's archivist key: the one key the launch network will let give founding seats
/// (ADR 0135, on `claude/launch-dna`).
/// Public, like any agent key; read once to write it into the launch DNA.
async fn founding_key(State(state): State<AppState>) -> Result<String, (StatusCode, String)> {
    let key = state
        .node
        .node_key("n-archivist")
        .await
        .map_err(|e| (StatusCode::SERVICE_UNAVAILABLE, e.to_string()))?;
    Ok(holochain_types::prelude::AgentPubKeyB64::from(key).to_string())
}

async fn readyz(State(state): State<AppState>) -> (StatusCode, Json<serde_json::Value>) {
    let ready = state.node.is_ready().await;
    let status = if ready {
        StatusCode::OK
    } else {
        StatusCode::SERVICE_UNAVAILABLE
    };
    // Uptime and resident memory let a session without Railway access see restarts and growth.
    let body = serde_json::json!({
        "conductor": ready,
        "uptimeSecs": state.started.elapsed().as_secs(),
        "rssMb": resident_mb(),
        // Thread count and the CPUs Holochain sizes its pools by (ADR 0062).
        "threads": status_field("Threads:"),
        "cpus": std::thread::available_parallelism().map_or(0, std::num::NonZero::get),
        // Live data vs allocator overhead, and how many apps and cells run (ADR 0064).
        "heap": heap::heap(),
        // Where RSS sits: brk heap, wasmer code, other anonymous maps, files (ADR 0066).
        "maps": maps::resident_by_kind(),
        "cells": state.node.cell_counts().await.ok(),
    });
    (status, Json(body))
}

/// This process's resident memory in MB (Linux), from `/proc/self/status`.
fn resident_mb() -> Option<u64> {
    status_field("VmRSS:").map(|kb| kb / 1024)
}

/// A numeric field of `/proc/self/status` (Linux).
fn status_field(name: &str) -> Option<u64> {
    let status = std::fs::read_to_string("/proc/self/status").ok()?;
    let line = status.lines().find(|l| l.starts_with(name))?;
    line.split_whitespace().nth(1)?.parse().ok()
}

/// The `/ws` URL on whatever host the browser used; Railway sets X-Forwarded-Proto.
pub fn ws_url(headers: &HeaderMap) -> String {
    let host = header(headers, "host").unwrap_or("localhost:8080");
    let secure = header(headers, "x-forwarded-proto") == Some("https");
    format!("{}://{host}/ws", if secure { "wss" } else { "ws" })
}

/// Client IP as seen by Railway's proxy (first X-Forwarded-For hop).
pub fn client_ip(headers: &HeaderMap) -> String {
    header(headers, "x-forwarded-for")
        .and_then(|v| v.split(',').next())
        .map_or_else(|| "direct".to_string(), |ip| ip.trim().to_string())
}

fn header<'a>(headers: &'a HeaderMap, name: &str) -> Option<&'a str> {
    headers.get(name).and_then(|v| v.to_str().ok())
}

/// An error the browser can show: a status and one readable sentence.
#[derive(Debug)]
pub struct ApiError(pub StatusCode, pub String);

impl ApiError {
    pub fn bad_request(message: impl Into<String>) -> Self {
        Self(StatusCode::BAD_REQUEST, message.into())
    }
}

impl From<anyhow::Error> for ApiError {
    fn from(e: anyhow::Error) -> Self {
        // A log-in's restore that hasn't finished (ADR 0128): the UI says so, never a fork.
        match e.downcast_ref::<crate::node::RestoreHold>() {
            Some(crate::node::RestoreHold::Waiting) => {
                return Self(
                    StatusCode::SERVICE_UNAVAILABLE,
                    "Your account's history is still on its way from the network. Try again in a minute.".into(),
                )
            }
            Some(crate::node::RestoreHold::Unrecoverable(_)) => {
                return Self(
                    StatusCode::CONFLICT,
                    "This account can't be restored: the network holds proof that it was used on two devices at once.".into(),
                )
            }
            None => {}
        }
        if crate::watchdog::is_stuck_init(&e.to_string()) {
            crate::watchdog::stuck_failure();
        }
        tracing::warn!(error = %e, "request failed");
        Self(StatusCode::INTERNAL_SERVER_ERROR, e.to_string())
    }
}

impl From<archive::api::Refusal> for ApiError {
    fn from(r: archive::api::Refusal) -> Self {
        let status = StatusCode::from_u16(r.status).unwrap_or(StatusCode::INTERNAL_SERVER_ERROR);
        Self(status, r.error)
    }
}

impl IntoResponse for ApiError {
    fn into_response(self) -> Response {
        (self.0, Json(serde_json::json!({ "error": self.1 }))).into_response()
    }
}

pub type ApiResult<T> = Result<Json<T>, ApiError>;
