//! ADR 0146: someone who never comes back. Bob updates and carries Ann's records across for
//! her; her bug, its comment and her heartbeat are all on the new network without her.

use archive::{carry_cell, migrate_cell, Moving};
use holochain::prelude::*;
use holochain::sweettest::{await_consistency, SweetConductorBatch};

mod common;

use common::migrate::{after, before, two_networks, AsAgent};

#[tokio::test(flavor = "multi_thread")]
async fn records_of_someone_who_never_updates_are_carried_by_others() {
    let mut conductors = SweetConductorBatch::standard(2).await;
    let (old, new) = two_networks(&mut conductors).await;
    let bug = before(&conductors, &old).await;
    await_consistency(&old).await.expect("consistency");

    let bob = AsAgent {
        handle: conductors[1].raw_handle(),
        agent: old[1].agent_pubkey().clone(),
    };
    let (from, to) = (old[1].cell_id(), new[1].cell_id());
    let own = Box::pin(migrate_cell(&bob, from, &bob, to, &mut Moving::default()))
        .await
        .expect("Bob's own");
    assert!(
        own.waiting > 0,
        "Bob's comment waits for Ann's bug: {own:?}"
    );
    let carried = Box::pin(carry_cell(
        &bob,
        from,
        &bob,
        to,
        &[],
        &mut Moving::default(),
    ))
    .await
    .expect("carrying");
    assert!(
        carried.moved > 0 && carried.refused == 0,
        "Bob carries Ann's records: {carried:?}"
    );
    await_consistency(&new).await.expect("consistency");
    let own = Box::pin(migrate_cell(&bob, from, &bob, to, &mut Moving::default()))
        .await
        .expect("Bob again");
    assert_eq!((own.waiting, own.refused), (0, 0), "{own:?}");
    await_consistency(&new).await.expect("consistency");

    let resolved: Vec<Option<ActionHash>> = conductors[1]
        .call(&new[1].zome("migrate"), "resolve", vec![bug])
        .await;
    let new_bug = resolved[0].clone().expect("Ann's bug was carried");
    after(&conductors, &new, &new_bug).await;

    // Ann comes back later: her own run finds everything already there and writes nothing.
    let ann = AsAgent {
        handle: conductors[0].raw_handle(),
        agent: old[0].agent_pubkey().clone(),
    };
    let back = Box::pin(migrate_cell(
        &ann,
        old[0].cell_id(),
        &ann,
        new[0].cell_id(),
        &mut Moving::default(),
    ))
    .await
    .expect("Ann's own");
    assert_eq!(
        (back.moved, back.waiting, back.refused),
        (0, 0, 0),
        "{back:?}"
    );
    common::shut_down(conductors).await;
}
