//! Founding seats (ADR 0135): the seed's key seats the first two accounts, and no more.

use holochain::prelude::*;
use holochain::sweettest::{await_consistency, SweetAgents, SweetConductorBatch};
use serde::Deserialize;
use sp_governance::standing::StandingLevel;

mod common;

#[derive(Deserialize, Debug)]
struct StandingView {
    level: StandingLevel,
    founder: bool,
}

#[tokio::test(flavor = "multi_thread")]
async fn the_seed_seats_its_first_two_accounts() {
    let mut conductors = SweetConductorBatch::standard(4).await;
    let mut agents = Vec::new();
    for i in 0..4 {
        agents.push(SweetAgents::one(conductors[i].keystore()).await);
    }
    // Agent 0 plays the seed; 1 and 2 sign up first, 3 comes later.
    let dna = common::directory_with_seats(&agents[0], 2).await;
    let mut cells = Vec::new();
    for (i, agent) in agents.iter().enumerate() {
        let app = conductors[i]
            .setup_app_for_agent("sp", agent.clone(), std::slice::from_ref(&dna))
            .await
            .expect("install app");
        cells.push(app.into_cells().remove(0));
    }
    conductors.exchange_peer_info().await;
    let seed = cells[0].zome("identity");

    for agent in &agents[1..3] {
        let seat: Option<ActionHash> = conductors[0]
            .call(&seed, "give_founding_seat", agent.clone())
            .await;
        assert!(seat.is_some(), "the first two accounts get a seat");
    }
    let late: Option<ActionHash> = conductors[0]
        .call(&seed, "give_founding_seat", agents[3].clone())
        .await;
    assert!(late.is_none(), "no third seat");
    await_consistency(&cells).await.expect("consistency");

    let third = cells[3].zome("identity");
    let refused: Option<ActionHash> = conductors[3]
        .call(&third, "give_founding_seat", agents[3].clone())
        .await;
    assert!(refused.is_none(), "only the seed's key gives seats");

    for (i, founder) in [(1, true), (2, true), (3, false)] {
        let seen: StandingView = conductors[3]
            .call(&third, "get_standing", agents[i].clone())
            .await;
        assert_eq!(seen.founder, founder, "agent {i}");
        let level = if founder {
            StandingLevel::Full
        } else {
            StandingLevel::New
        };
        assert_eq!(seen.level, level, "agent {i}");
    }

    // A seated founder vouches with its seat as proof, so the vouch chain can begin.
    let first = cells[1].zome("identity");
    let vouched: Result<ActionHash, _> = conductors[1]
        .call_fallible(&first, "vouch", agents[3].clone())
        .await;
    assert!(vouched.is_ok(), "a seated founder can vouch: {vouched:?}");
    common::shut_down(conductors).await;
}
