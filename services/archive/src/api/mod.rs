//! The index's answers, with the gateway's `/index/*` parameters, checks and shapes. The
//! gateway's routes are thin over these, and the desktop app's `feed_index` command answers
//! the same routes with them (ADR 0123), so both give the same answers and error codes.

mod feed;
mod links;
mod place;

use serde::de::DeserializeOwned;
use serde::Serialize;

pub use feed::{paused, people, projects, scopes, FeedPage, FeedParams, SearchParams};
pub use links::{edges, links, LinkEdge, LinkNode, LinksPage, LinksParams};
pub use place::{map_markers, region, Center, MarkerPage, MarkerParams, RegionPage, RegionParams};

use crate::{PeopleIndex, ProjectIndex};

/// A refused request: its HTTP status and web's error code.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct Refusal {
    pub status: u16,
    pub error: String,
}

impl Refusal {
    pub const BAD_REQUEST: u16 = 400;
    pub const NOT_FOUND: u16 = 404;
    pub const UNPROCESSABLE: u16 = 422;
    pub const UNAVAILABLE: u16 = 503;

    pub fn new(status: u16, error: impl Into<String>) -> Self {
        Self {
            status,
            error: error.into(),
        }
    }

    fn invalid(code: &str) -> Self {
        Self::new(Self::UNPROCESSABLE, code)
    }
}

/// Now, in microseconds since the epoch (the index's clock).
fn now_micros() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_or(0, |d| i64::try_from(d.as_micros()).unwrap_or(i64::MAX))
}

/// The answer to `/index/<route>?<query>` (`query` URL-encoded, as a browser sends it), as
/// JSON. Routes: `projects`, `people`, `scopes`, `paused`, `map-markers`, `region`, `links`, `network`.
///
/// # Errors
/// A [`Refusal`] with the gateway's status and code: 400 for parameters that don't parse,
/// 404 for an unknown route, 422 for web's checks.
pub async fn answer(
    index: &ProjectIndex,
    people_index: &PeopleIndex,
    route: &str,
    query: &str,
) -> Result<serde_json::Value, Refusal> {
    match route {
        "projects" => json(projects(index, &parse(query)?).await),
        "people" => json(people(people_index, &parse(query)?).await?),
        "scopes" => json(scopes(index, &parse(query)?).await),
        "paused" => json(paused(people_index).await),
        "map-markers" => json(map_markers(index, &parse(query)?).await?),
        "region" => json(region(index, &parse(query)?).await?),
        "links" => json(links(index, &parse(query)?).await),
        "network" => match people_index.network().summary().await {
            Some(summary) => json(summary),
            None => Err(Refusal::new(Refusal::UNAVAILABLE, "network_not_ready")),
        },
        _ => Err(Refusal::new(Refusal::NOT_FOUND, "unknown_index_route")),
    }
}

fn parse<P: DeserializeOwned>(query: &str) -> Result<P, Refusal> {
    serde_urlencoded::from_str(query)
        .map_err(|e| Refusal::new(Refusal::BAD_REQUEST, format!("invalid_query: {e}")))
}

fn json(answer: impl Serialize) -> Result<serde_json::Value, Refusal> {
    serde_json::to_value(answer).map_err(|e| Refusal::new(500, e.to_string()))
}

#[cfg(test)]
mod tests;
