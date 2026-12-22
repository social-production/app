//! `GET /index/map-markers`: web-backend's `/feeds/map-markers` over this node's index (M6
//! phase 4a, ADR 0082). Parameters, checks and answer: `archive::api` (ADR 0123).

use archive::api::{self, MarkerPage, MarkerParams};
use axum::extract::{Query, State};
use axum::Json;

use super::index::read_index;
use super::{ApiResult, AppState};

pub async fn map_markers(
    State(state): State<AppState>,
    Query(p): Query<MarkerParams>,
) -> ApiResult<MarkerPage> {
    Ok(Json(api::map_markers(read_index(&state)?, &p).await?))
}
