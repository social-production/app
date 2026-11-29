//! The routes' checks and shapes, as the gateway and the desktop both answer them.

use super::{answer, Refusal};
use crate::{PeopleIndex, ProjectIndex};

async fn ask(route: &str, query: &str) -> Result<serde_json::Value, Refusal> {
    answer(
        &ProjectIndex::default(),
        &PeopleIndex::default(),
        route,
        query,
    )
    .await
}

#[tokio::test]
async fn empty_index_answers_in_the_gateways_shapes() {
    let feed = ask("projects", "sort=recent&limit=5").await.expect("feed");
    assert_eq!(feed, serde_json::json!({ "items": [], "total": 0 }));
    assert_eq!(ask("people", "q=maya").await, Ok(serde_json::json!([])));
    assert_eq!(ask("scopes", "").await, Ok(serde_json::json!([])));
    assert_eq!(ask("paused", "").await, Ok(serde_json::json!([])));
    let map = ask("map-markers", "lat=-37.8&lon=144.9&window=week")
        .await
        .expect("markers");
    assert_eq!(map["radius_km"], 25);
    assert_eq!(map["window"], "week");
    assert_eq!(map["filter"], "all");
    let region = ask("region", "lat=-37.8&lon=144.9&filter=Events&radius_km=10")
        .await
        .expect("region");
    assert_eq!(region["filter"], "events");
    assert_eq!(region["radiusKm"], 10);
    assert_eq!(region["sort"], "trending");
    assert_eq!(region["center"]["latitude"], -37.8);
}

#[tokio::test]
async fn refuses_with_the_gateways_codes() {
    let code = |r: Result<serde_json::Value, Refusal>| {
        let refusal = r.expect_err("a refusal");
        (refusal.status, refusal.error)
    };
    assert_eq!(
        code(ask("region", "lat=91&lon=0").await),
        (422, "region_coordinates_out_of_range".into())
    );
    assert_eq!(
        code(ask("map-markers", "lat=0&lon=0&radius_km=0").await),
        (422, "invalid_region_radius".into())
    );
    assert_eq!(
        code(ask("map-markers", "lat=0&lon=0&date_from=soon").await),
        (422, "invalid_date_filter".into())
    );
    assert_eq!(
        code(ask("feed", "").await),
        (404, "unknown_index_route".into())
    );
    let (status, error) = code(ask("region", "lon=0").await);
    assert_eq!(status, 400);
    assert!(error.starts_with("invalid_query"), "{error}");
}
