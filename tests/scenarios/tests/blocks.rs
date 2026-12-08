//! Blocking (ADR 0133): a private list on your own chain. Blocking twice keeps one entry,
//! unblocking removes it, nobody blocks themselves, and the list never reaches anyone else.

use holochain::prelude::*;
use holochain::sweettest::{await_consistency, SweetConductorBatch};
use serde::Deserialize;

mod common;

#[derive(Deserialize, Debug)]
struct BlockView {
    agent: AgentPubKey,
}

fn agents(v: Vec<BlockView>) -> Vec<AgentPubKey> {
    v.into_iter().map(|b| b.agent).collect()
}

#[tokio::test(flavor = "multi_thread")]
async fn blocks_are_private_and_undone() {
    let mut conductors = SweetConductorBatch::standard(2).await;
    let cells = common::directory_network(&mut conductors, 1).await;
    let (ann, bob) = (cells[0].zome("identity"), cells[1].zome("identity"));
    let ann_key = cells[0].agent_pubkey().clone();
    let bob_key = cells[1].agent_pubkey().clone();

    let () = conductors[0].call(&ann, "block", bob_key.clone()).await;
    let () = conductors[0].call(&ann, "block", bob_key.clone()).await;
    let mine: Vec<BlockView> = conductors[0].call(&ann, "my_blocks", ()).await;
    assert_eq!(
        agents(mine),
        vec![bob_key.clone()],
        "blocking twice keeps one block"
    );

    let me: Result<(), _> = conductors[0]
        .call_fallible(&ann, "block", ann_key.clone())
        .await;
    assert!(me.is_err(), "nobody blocks themselves");

    // Bob's own list is his: Ann's block never shows there.
    await_consistency(&cells).await.expect("consistency");
    let his: Vec<BlockView> = conductors[1].call(&bob, "my_blocks", ()).await;
    assert!(his.is_empty());

    let () = conductors[0].call(&ann, "unblock", bob_key.clone()).await;
    let after: Vec<BlockView> = conductors[0].call(&ann, "my_blocks", ()).await;
    assert!(after.is_empty(), "unblocking removes the block");
    let () = conductors[0].call(&ann, "block", bob_key.clone()).await;
    let again: Vec<BlockView> = conductors[0].call(&ann, "my_blocks", ()).await;
    assert_eq!(
        agents(again),
        vec![bob_key],
        "a person can be blocked again"
    );
}
