//! `GET /index/region`: web-backend's `/feeds/region` over this node's index (M6 phase 4c,
//! ADR 0084). Parameters, checks and answer: `archive::api` (ADR 0123).

use archive::api::{self, RegionPage, RegionParams};
use axum::extract::{Query, State};
use axum::Json;

use super::index::read_index;
use super::{ApiResult, AppState};

pub async fn region(
    State(state): State<AppState>,
    Query(p): Query<RegionParams>,
) -> ApiResult<RegionPage> {
    Ok(Json(api::region(read_index(&state)?, &p).await?))
}
