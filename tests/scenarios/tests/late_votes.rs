//! Votes changed by somebody the others can't reach (ADR 0191): a decision made without them
//! holds only if it is what everyone's latest votes say once those arrive.

use holochain::prelude::*;
use holochain::sweettest::{
    await_consistency, SweetConductor, SweetConductorBatch, SweetConductorConfig,
};

mod common;

use common::net::{charter, Net};
use common::votes::{agreed, close, propose, seen, vote};

const ALL: [usize; 3] = [0, 1, 2];

/// Introduce the running agents `which` to each other (bootstrap is off).
async fn introduce(net: &Net, which: &[usize]) {
    tokio::time::timeout(std::time::Duration::from_secs(30), async {
        while !SweetConductor::exchange_peer_info(which.iter().map(|&i| &net.conductors[i])).await {
            tokio::time::sleep(std::time::Duration::from_millis(10)).await;
        }
    })
    .await
    .expect("introduce agents");
}

async fn neighbours() -> Net {
    let config = SweetConductorConfig::rendezvous(false);
    let mut conductors = SweetConductorBatch::from_config_rendezvous(3, config).await;
    let seed = format!("{}late", common::COMMONS);
    let cells = common::install_project_with_directory(&mut conductors, 3, &seed).await;
    let mut net = Net {
        conductors,
        cells,
        space: None,
    };
    introduce(&net, &ALL).await;
    let space: ActionHash = net
        .call(0, "project", "create_charter", charter("productive"))
        .await;
    net.space = Some(space);
    net.settle().await;
    for i in [1, 2] {
        let _: () = net.call(i, "project", "join", ()).await;
        net.settle().await;
    }
    net
}

#[tokio::test(flavor = "multi_thread")]
async fn a_change_that_arrives_late_still_counts() {
    let mut net = neighbours().await;
    let refused = propose(&net, 0, "A new gate.").await;
    let agreed_on = propose(&net, 0, "A new tap.").await;
    net.settle().await;
    vote(&net, 1, &refused, "No").await;
    vote(&net, 1, &agreed_on, "Yes").await;
    net.settle().await;

    // Out of reach, the second one changes both votes.
    for i in [0, 2] {
        net.conductors[i].shutdown().await;
    }
    vote(&net, 1, &refused, "Yes").await;
    vote(&net, 1, &agreed_on, "Neutral").await;
    net.conductors[1].shutdown().await;

    // Without hearing of it, the others decide.
    for i in [0, 2] {
        net.conductors[i].startup().await;
    }
    introduce(&net, &[0, 2]).await;
    vote(&net, 2, &refused, "No").await;
    vote(&net, 2, &agreed_on, "Yes").await;
    let pair = [&net.cells[0].1, &net.cells[2].1];
    await_consistency(pair).await.expect("the two in reach");
    assert_eq!(seen(&net, 0, &refused).await.is(), (1, 2, "Rejected"));
    assert_eq!(seen(&net, 0, &agreed_on).await.is(), (3, 0, "Passed"));

    // The changes arrive. Neither result is what the votes say, so neither holds.
    net.conductors[1].startup().await;
    introduce(&net, &ALL).await;
    net.settle().await;
    agreed(&net, &ALL, &refused, |s| s.is() == (2, 1, "Open")).await;
    agreed(&net, &ALL, &agreed_on, |s| s.is() == (2, 0, "Open")).await;

    // The first is settled the other way, which any member's app writes down.
    close(&net, 0, &refused).await;
    agreed(&net, &ALL, &refused, |s| s.is() == (2, 1, "Passed")).await;
    // The second is open again: one more vote is needed, and theirs can still change.
    vote(&net, 1, &agreed_on, "No").await;
    agreed(&net, &ALL, &agreed_on, |s| s.is() == (2, 1, "Passed")).await;
    net.shut_down().await;
}
