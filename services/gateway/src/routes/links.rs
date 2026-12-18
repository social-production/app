//! `GET /index/links`: every link between listed spaces, for the map's links overlay
//! (ADR 0154). Parameters and answer: `archive::api`.

use archive::api::{self, LinksPage, LinksParams};
use axum::extract::{Query, State};
use axum::Json;

use super::{ApiResult, AppState};

pub async fn links(
    State(state): State<AppState>,
    Query(p): Query<LinksParams>,
) -> ApiResult<LinksPage> {
    Ok(Json(api::links(&state.node.index, &p).await))
}
