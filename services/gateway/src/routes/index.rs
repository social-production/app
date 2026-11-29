//! `GET /index/projects`, `people`, `paused` and `scopes`: the project feed with web's sorts
//! and windows, plus search (docs/plans/M2-projects.md). Public, read-only, served from this
//! node's index; the answers live in `archive::api`, shared with the desktop app (ADR 0123).

use archive::api::{self, FeedPage, FeedParams, SearchParams};
use axum::extract::{Query, State};
use axum::Json;

use super::{ApiResult, AppState};
use crate::node::{PersonCard, ProjectCard};

pub async fn projects(
    State(state): State<AppState>,
    Query(p): Query<FeedParams>,
) -> ApiResult<FeedPage> {
    Ok(Json(api::projects(&state.node.index, &p).await))
}

/// `GET /index/people?q=`: people whose name or bio matches, for web's Search page.
pub async fn people(
    State(state): State<AppState>,
    Query(p): Query<SearchParams>,
) -> ApiResult<Vec<PersonCard>> {
    Ok(Json(api::people(&state.node.people, &p).await))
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
    Ok(Json(api::scopes(&state.node.index, &p).await))
}
