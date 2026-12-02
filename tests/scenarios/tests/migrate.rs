//! ADR 0131: a person's own records move into a new network (a reset), with the hashes that
//! point at other records swapped, including records other people moved.
//!
//! The "new network" here is the same DNA with another network seed: it has a new DNA hash
//! and so new action hashes, which is what a reset does. A changed integrity zome also brings
//! time rules that reject replayed history; those need the launch integrity (ADR 0131
//! amendment), so this checks only the moving.

use holochain::prelude::*;
use holochain::sweettest::{await_consistency, SweetConductorBatch};

mod common;

use common::migrate::{after, before, export, import, two_networks};

#[tokio::test(flavor = "multi_thread")]
async fn own_records_move_and_references_follow_their_author() {
    let mut conductors = SweetConductorBatch::standard(2).await;
    let (old, new) = two_networks(&mut conductors).await;
    let dnas = (old[0].dna_hash().clone(), new[0].dna_hash().clone());
    let bug = before(&conductors, &old).await;

    // Bob moves first: his comment points at Ann's bug, which hasn't moved, so it waits.
    let bob_old = export(&conductors, 1, &old[1]).await;
    let all = bob_old.records.clone();
    let bob = import(&conductors, 1, &new[1], &bob_old, all, &dnas).await;
    assert!(!bob.waiting.is_empty(), "the comment waits for Ann's bug");

    // Ann moves: her bug and heartbeat come across, and her old hashes point at the new ones.
    let ann_old = export(&conductors, 0, &old[0]).await;
    let all = ann_old.records.clone();
    let ann = import(&conductors, 0, &new[0], &ann_old, all, &dnas).await;
    assert!(ann.waiting.is_empty(), "Ann's wait: {:?}", ann.waiting);
    let (_, new_bug) = ann
        .moved
        .iter()
        .find(|(o, _)| *o == bug)
        .expect("the bug moved");
    assert_ne!(*new_bug, bug, "a new network gives new hashes");
    await_consistency(&new).await.expect("consistency");
    let resolved: Vec<Option<ActionHash>> = conductors[1]
        .call(&new[1].zome("migrate"), "resolve", vec![bug.clone()])
        .await;
    assert_eq!(resolved, vec![Some(new_bug.clone())], "Bob finds the bug");

    // Bob's next start: only what waited is sent again, and now it moves.
    let again: Vec<Record> = bob_old
        .records
        .iter()
        .filter(|r| bob.waiting.contains(r.action_address()))
        .cloned()
        .collect();
    let bob = import(&conductors, 1, &new[1], &bob_old, again, &dnas).await;
    assert!(bob.waiting.is_empty(), "Bob's wait: {:?}", bob.waiting);
    assert!(!bob.moved.is_empty());
    await_consistency(&new).await.expect("consistency");

    after(&conductors, &new, new_bug).await;
    common::shut_down(conductors).await;
}
