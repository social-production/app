//! Pinned items (ADR 0129): a channel's or community's pins change by an edit, decided as its
//! other edits are; the Platform channel takes pin edits and nothing else, from anyone.

use holochain::prelude::*;
use serde::{Deserialize, Serialize};

mod common;

use common::net::{charter, Charter, Net};

#[derive(Serialize, Debug)]
enum ProposalKind {
    Edit {
        title: Option<String>,
        description: Option<String>,
        location: Option<String>,
        pins: Option<Vec<ActionHash>>,
    },
}

#[derive(Serialize, Debug)]
enum VoteChoice {
    Yes,
}

#[derive(Serialize, Debug)]
struct VoteInput {
    proposal: ActionHash,
    choice: VoteChoice,
}

#[derive(Deserialize, Debug)]
struct Pinned {
    #[serde(default)]
    pins: Option<Vec<ActionHash>>,
}

#[derive(Deserialize, Debug)]
struct ProjectView {
    charter: Option<Pinned>,
}

fn pin(pins: Vec<ActionHash>) -> ProposalKind {
    ProposalKind::Edit {
        title: None,
        description: None,
        location: None,
        pins: Some(pins),
    }
}

/// A stand-in directory listing: integrity can't read the directory, so any hash is a pin.
fn listing(n: u8) -> ActionHash {
    ActionHash::from_raw_36(vec![n; 36])
}

async fn pins(net: &Net, i: usize) -> Option<Vec<ActionHash>> {
    let view: Option<ProjectView> = net.call(i, "project", "get_project", ()).await;
    view.and_then(|v| v.charter).and_then(|c| c.pins)
}

async fn pass(net: &Net, proposal: &ActionHash, voters: &[usize]) {
    net.settle().await;
    for &voter in voters {
        let vote = VoteInput {
            proposal: proposal.clone(),
            choice: VoteChoice::Yes,
        };
        let _: ActionHash = net.call(voter, "governance", "vote", vote).await;
        net.settle().await;
    }
}

#[tokio::test(flavor = "multi_thread")]
async fn a_channel_pins_and_unpins_by_vote() {
    let food = Charter {
        title: "Food".into(),
        subtype: "open".into(),
        ..charter("channel")
    };
    let net = Net::with_charter(3, 3, "pins", food).await;
    assert_eq!(pins(&net, 0).await, None, "founded with none");

    for bad in [
        pin(vec![listing(1); 2]),
        pin((1..=4).map(listing).collect()),
    ] {
        let refused: Result<ActionHash, String> =
            net.try_call(0, "governance", "propose", bad).await;
        assert!(refused.is_err(), "at most 3 different pins: {refused:?}");
    }

    let proposal: ActionHash = net
        .call(0, "governance", "propose", pin(vec![listing(1)]))
        .await;
    pass(&net, &proposal, &[1, 2]).await;
    assert_eq!(pins(&net, 2).await, Some(vec![listing(1)]), "pinned");

    let proposal: ActionHash = net.call(1, "governance", "propose", pin(vec![])).await;
    pass(&net, &proposal, &[0, 2]).await;
    assert_eq!(pins(&net, 0).await, Some(vec![]), "unpinned");
    net.shut_down().await;
}

const PLATFORM_DESCRIPTION: &str = "The channel for the whole network. Follow it to see platform-wide projects, events, and governance.";

#[tokio::test(flavor = "multi_thread")]
async fn the_platform_keeps_its_name_but_takes_other_edits() {
    let platform = Charter {
        title: "platform".into(),
        description: PLATFORM_DESCRIPTION.into(),
        subtype: "open".into(),
        ..charter("channel")
    };
    let net = Net::with_charter(3, 3, "platform-pins", platform).await;
    // Tags use its name, so a new name is refused (ADR 0148).
    let renamed = ProposalKind::Edit {
        title: Some("mine".into()),
        description: None,
        location: None,
        pins: None,
    };
    let refused: Result<ActionHash, String> =
        net.try_call(0, "governance", "propose", renamed).await;
    assert!(refused.is_err(), "the name stays: {refused:?}");

    // Its description is the network's to change, by the same vote as its pins.
    let described = ProposalKind::Edit {
        title: None,
        description: Some("Where the whole network meets.".into()),
        location: None,
        pins: None,
    };
    let proposal: ActionHash = net.call(0, "governance", "propose", described).await;
    pass(&net, &proposal, &[1, 2]).await;

    // None pins the Network software; an empty list unpins it.
    assert_eq!(pins(&net, 0).await, None);
    let proposal: ActionHash = net.call(0, "governance", "propose", pin(vec![])).await;
    pass(&net, &proposal, &[1, 2]).await;
    assert_eq!(
        pins(&net, 1).await,
        Some(vec![]),
        "unpinned on the Platform"
    );
    net.shut_down().await;
}
