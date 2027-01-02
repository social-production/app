//! `GET /index/projects`, `people`, `paused` and `scopes`: the project feed with web's sorts
//! and windows, plus search (docs/plans/M2-projects.md). Public, read-only, served from this
//! node's index; the answers live in `archive::api`, shared with the desktop app (ADR 0123).

use archive::api::{self, FeedPage, FeedParams, SearchParams};
use axum::extract::{Query, State};
use axum::Json;

use super::{ApiError, ApiResult, AppState};
use crate::node::{PersonCard, ProjectCard};

/// The feed index, or 503 `index_not_ready` until it has been read once after a start (about
/// five minutes on the live seed): an empty answer would say the network has nothing in it. The
/// desktop refuses the same way (`native/src/feed.rs`), and the UI waits.
pub(super) fn read_index(state: &AppState) -> Result<&archive::ProjectIndex, ApiError> {
    if state.node.index_ready() {
        return Ok(&state.node.index);
    }
    Err(ApiError(
        axum::http::StatusCode::SERVICE_UNAVAILABLE,
        "index_not_ready".into(),
    ))
}

pub async fn projects(
    State(state): State<AppState>,
    Query(p): Query<FeedParams>,
) -> ApiResult<FeedPage> {
    Ok(Json(api::projects(read_index(&state)?, &p).await))
}

/// `GET /index/people?q=`: people whose name or bio matches, for web's Search page.
pub async fn people(
    State(state): State<AppState>,
    Query(p): Query<SearchParams>,
) -> ApiResult<Vec<PersonCard>> {
    let found = api::people(&state.node.people, &p).await;
    Ok(Json(found?))
}

/// `GET /index/paused`: agents a bot review paused (web's `bootstrap.pausedUsernames`).
pub async fn paused(State(state): State<AppState>) -> ApiResult<Vec<String>> {
    Ok(Json(api::paused(&state.node.people).await))
}

/// `GET /index/scopes?q=`: channels and communities for Discover and tag search (ADR 0068).
pub async fn scopes(
    State(state): State<AppState>,
    Query(p): Query<SearchParams>,
) -> ApiResult<Vec<ProjectCard>> {
    Ok(Json(api::scopes(read_index(&state)?, &p).await))
}

/// `GET /index/network`: the Network page's numbers (ADR 0132); 503 until the first round.
pub async fn network(
    State(state): State<AppState>,
) -> Result<Json<archive::NetworkSummary>, (axum::http::StatusCode, &'static str)> {
    state
        .node
        .people
        .network()
        .summary()
        .await
        .map(Json)
        .ok_or((
            axum::http::StatusCode::SERVICE_UNAVAILABLE,
            "network_not_ready",
        ))
}
