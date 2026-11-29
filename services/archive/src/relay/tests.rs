//! The relay's rules, without a network (the scenario `index_relay.rs` adds the network).

use std::time::{Duration, Instant};

use holochain_types::prelude::AgentPubKey;

use super::{reading, respond, Answer, Ask, Heard, Limiter, Relay, PER_ASKER};
use crate::api::Refusal;
use crate::{PeopleIndex, ProjectIndex};

fn agent(n: u8) -> AgentPubKey {
    AgentPubKey::from_raw_32(vec![n; 32])
}

fn ask(route: &str, query: &str) -> Ask {
    Ask {
        id: 7,
        route: route.into(),
        query: query.into(),
    }
}

#[test]
fn each_asker_gets_sixty_a_minute() {
    let limiter = Limiter::default();
    let start = Instant::now();
    for _ in 0..PER_ASKER {
        assert!(limiter.allow(&agent(1), start));
    }
    assert!(!limiter.allow(&agent(1), start), "the 61st is refused");
    assert!(limiter.allow(&agent(2), start), "others still get answers");
    let later = start + Duration::from_secs(61);
    assert!(
        limiter.allow(&agent(1), later),
        "a minute later they may ask again"
    );
}

#[tokio::test]
async fn answers_carry_the_routes_json_or_their_refusal() {
    let (index, people, limiter) = (
        ProjectIndex::default(),
        PeopleIndex::default(),
        Limiter::default(),
    );
    let feed = respond(
        &index,
        &people,
        &limiter,
        &agent(1),
        &ask("projects", "limit=5"),
    )
    .await;
    assert_eq!(feed.id, 7);
    assert_eq!(
        reading(&feed),
        Ok(serde_json::json!({ "items": [], "total": 0 }))
    );
    let bad = respond(
        &index,
        &people,
        &limiter,
        &agent(1),
        &ask("region", "lat=91&lon=0"),
    )
    .await;
    assert_eq!(bad.status, 422);
    assert_eq!(
        reading(&bad),
        Err(Refusal::new(422, "region_coordinates_out_of_range"))
    );
    let junk = Answer {
        id: 7,
        status: 200,
        body: "<html>".into(),
    };
    assert_eq!(reading(&junk).map_err(|r| r.status), Err(502));
}

/// The shape the zome emits (`index_relay::Heard`): `{ from, relay: { ask: {…} } }`.
#[test]
fn reads_the_zomes_messages() {
    let heard = Heard {
        from: agent(3),
        relay: Relay::Ask(ask("people", "q=maya")),
    };
    let json = serde_json::to_value(&heard).expect("encodes");
    assert_eq!(json["relay"]["ask"]["route"], "people");
    assert_eq!(json["relay"]["ask"]["query"], "q=maya");
}
