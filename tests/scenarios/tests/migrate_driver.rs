//! ADR 0131: the migration driver (`archive::migrate_cell`) that the seed and the desktop run
//! on each start. It keeps no memory between runs: it asks what already moved.

use archive::{migrate_cell, CellReport, Moving};
use holochain::prelude::*;
use holochain::sweettest::{await_consistency, SweetCell, SweetConductorBatch};

mod common;

use common::migrate::{after, before, two_networks, AsAgent};

/// One run of the driver for person `i` (the seed's or a desktop's, on each start).
async fn run(
    conductors: &SweetConductorBatch,
    i: usize,
    old: &[SweetCell],
    new: &[SweetCell],
) -> CellReport {
    let calls = AsAgent {
        handle: conductors[i].raw_handle(),
        agent: old[i].agent_pubkey().clone(),
    };
    Box::pin(migrate_cell(
        &calls,
        old[i].cell_id(),
        &calls,
        new[i].cell_id(),
        &mut Moving::default(),
    ))
    .await
    .expect("a migration run")
}

/// The driver (`archive::migrate_cell`) needs no memory between runs: it asks what already
/// moved, so running it again on every start finishes what waited and moves nothing twice.
#[tokio::test(flavor = "multi_thread")]
async fn the_driver_finishes_on_a_later_start_and_never_moves_twice() {
    let mut conductors = SweetConductorBatch::standard(2).await;
    let (old, new) = two_networks(&mut conductors).await;
    let bug = before(&conductors, &old).await;

    let bob = run(&conductors, 1, &old, &new).await;
    assert!(
        bob.waiting > 0 && bob.refused == 0,
        "Bob waits for Ann: {bob:?}"
    );
    let ann = run(&conductors, 0, &old, &new).await;
    assert!(
        ann.moved > 0 && ann.waiting == 0 && ann.refused == 0,
        "Ann moves: {ann:?}"
    );
    await_consistency(&new).await.expect("consistency");

    let bob_again = run(&conductors, 1, &old, &new).await;
    assert_eq!(
        (bob_again.waiting, bob_again.refused),
        (0, 0),
        "{bob_again:?}"
    );
    assert_eq!(
        bob_again.already, bob.moved,
        "what moved first time is skipped"
    );
    let ann_again = run(&conductors, 0, &old, &new).await;
    assert_eq!(
        (ann_again.moved, ann_again.already),
        (0, ann.moved),
        "{ann_again:?}"
    );
    await_consistency(&new).await.expect("consistency");

    let resolved: Vec<Option<ActionHash>> = conductors[1]
        .call(&new[1].zome("migrate"), "resolve", vec![bug])
        .await;
    let new_bug = resolved[0].clone().expect("the bug moved");
    after(&conductors, &new, &new_bug).await;
    common::shut_down(conductors).await;
}
