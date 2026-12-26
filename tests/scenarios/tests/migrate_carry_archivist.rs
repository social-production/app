//! ADR 0146: an always-on node carries what's public. Neither Ann nor Bob ever updates; the
//! archivist, which writes nothing of its own, starts from everyone in the old directory and
//! brings Ann's bug, Bob's comment on it and Ann's heartbeat across for them.

use archive::{carry_cell, everyone, Moving};
use holochain::prelude::*;
use holochain::sweettest::{
    await_consistency, await_consistency_s, SweetAgents, SweetCell, SweetConductorBatch,
};
use serde::Serialize;

mod common;

use common::migrate::{after, before, AsAgent};

#[derive(Serialize, Debug)]
struct ProfileInput {
    name: String,
    bio: String,
    home_area: String,
    avatar: Option<identity_integrity::Avatar>,
}

/// Ann and Bob (founders) and an archivist, each on an old and a new directory network.
async fn three_on_two_networks(
    conductors: &mut SweetConductorBatch,
) -> (Vec<SweetCell>, Vec<SweetCell>) {
    let mut agents = Vec::new();
    for i in 0..3 {
        agents.push(SweetAgents::one(conductors[i].keystore()).await);
    }
    let old = common::directory_with_founders(&agents[..2]).await;
    let new = common::directory_with_founders_on(&agents[..2], Some("after the reset")).await;
    let (mut before, mut after) = (Vec::new(), Vec::new());
    for (i, agent) in agents.into_iter().enumerate() {
        let app = conductors[i]
            .setup_app_for_agent("old", agent.clone(), std::slice::from_ref(&old))
            .await
            .expect("old app");
        before.push(app.into_cells().remove(0));
        let app = conductors[i]
            .setup_app_for_agent("new", agent, std::slice::from_ref(&new))
            .await
            .expect("new app");
        after.push(app.into_cells().remove(0));
    }
    conductors.exchange_peer_info().await;
    (before, after)
}

/// Wait for what was carried. Takes about 8 s, but now and then one node takes in nothing for the
/// whole of the usual 60 s wait. A node checks records one after another, and a request to another node
/// that gets no answer holds the rest up for 60 s too: the likely cause, though it was never caught
/// recovering. One that stays stuck still fails here; the time says which it was.
async fn everybody_has_it(cells: &[SweetCell]) {
    let started = std::time::Instant::now();
    await_consistency_s(200, cells).await.expect("consistency");
    eprintln!(
        "everybody had the carried records after {:.1?}",
        started.elapsed()
    );
}

#[tokio::test(flavor = "multi_thread")]
async fn an_archivist_carries_public_records_for_people_who_never_update() {
    let mut conductors = SweetConductorBatch::standard(3).await;
    let (old, new) = three_on_two_networks(&mut conductors).await;
    let _: ActionHash = conductors[0]
        .call(
            &old[0].zome("identity"),
            "set_profile",
            ProfileInput {
                name: "Ann".into(),
                bio: String::new(),
                home_area: "Brisbane".into(),
                avatar: None,
            },
        )
        .await;
    let bug = before(&conductors, &old).await;
    await_consistency(&old).await.expect("consistency");

    let archivist = AsAgent {
        handle: conductors[2].raw_handle(),
        agent: old[2].agent_pubkey().clone(),
    };
    let (from, to) = (old[2].cell_id(), new[2].cell_id());
    let people = everyone(&archivist, from).await;
    assert!(
        people.contains(old[0].agent_pubkey()),
        "Ann is in the directory: {people:?}"
    );
    let carried = Box::pin(carry_cell(
        &archivist,
        from,
        &archivist,
        to,
        &people,
        &mut Moving::default(),
    ))
    .await
    .expect("carrying");
    assert!(
        carried.moved > 0 && carried.refused == 0,
        "the archivist carries Ann's and Bob's records: {carried:?}"
    );
    everybody_has_it(&new).await;

    let resolved: Vec<Option<ActionHash>> = conductors[2]
        .call(&new[2].zome("migrate"), "resolve", vec![bug])
        .await;
    let new_bug = resolved[0].clone().expect("Ann's bug was carried");
    after(&conductors, &new, &new_bug).await;

    // A second run (the next start) finds everything there and carries nothing new.
    let again = Box::pin(carry_cell(
        &archivist,
        from,
        &archivist,
        to,
        &people,
        &mut Moving::default(),
    ))
    .await
    .expect("carrying again");
    assert_eq!((again.moved, again.refused), (0, 0), "{again:?}");
    common::shut_down(conductors).await;
}
