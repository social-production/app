//! Channels and communities (ADR 0068): spaces whose title is their handle and subtype their
//! join policy. Public ones live in the commons; a closed community needs a private seed.
//! Members vote people out; nothing renames a scope, and only scopes remove members.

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
    },
    RemoveMember {
        agent: AgentPubKey,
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

/// One event listed on a closed community (ADR 0069).
#[derive(Deserialize, Debug)]
struct ScopeItem {
    seed: String,
    author: AgentPubKey,
}

#[derive(Deserialize, Debug)]
struct ProjectView {
    members: Vec<AgentPubKey>,
}

fn scope(mode: &str, handle: &str, policy: &str) -> Charter {
    Charter {
        title: handle.into(),
        description: "Growing food together.".into(),
        subtype: policy.into(),
        ..charter(mode)
    }
}

fn agent(net: &Net, i: usize) -> AgentPubKey {
    net.cells[i].1.agent_pubkey().clone()
}

async fn members(net: &Net, i: usize) -> Vec<AgentPubKey> {
    let view: Option<ProjectView> = net.call(i, "project", "get_project", ()).await;
    view.expect("the channel").members
}

#[tokio::test(flavor = "multi_thread")]
async fn members_vote_someone_out_of_a_channel() {
    // Agents 0–2 are founders (Full); agent 3 is New. Agent 0 creates #food. All 4 members are
    // counted (ADR 0118), and 3 of 4 must vote (sp_governance quorum).
    let net = Net::with_charter(4, 3, "scopes", scope("channel", "Food", "open")).await;
    assert_eq!(members(&net, 0).await.len(), 4);

    for bad in [
        scope("channel", "Food", "closed"),
        scope("channel", "Platform", "open"),
        scope("community", "Two words", "open"),
        scope("community", "Brunswick", "closed"),
    ] {
        let refused: Result<ActionHash, String> =
            net.try_call(0, "project", "create_charter", bad).await;
        assert!(refused.is_err(), "refused in the commons: {refused:?}");
    }
    let rename = ProposalKind::Edit {
        title: Some("Food2".into()),
        description: None,
        location: None,
    };
    let renamed: Result<ActionHash, String> =
        net.try_call(0, "governance", "propose", rename).await;
    assert!(renamed.is_err(), "a handle stays");

    let out = ProposalKind::RemoveMember {
        agent: agent(&net, 3),
    };
    let proposal: ActionHash = net.call(0, "governance", "propose", out).await;
    net.settle().await;
    for voter in [1, 2] {
        let vote = VoteInput {
            proposal: proposal.clone(),
            choice: VoteChoice::Yes,
        };
        let _: ActionHash = net.call(voter, "governance", "vote", vote).await;
        net.settle().await;
    }
    let left = members(&net, 0).await;
    assert_eq!(left.len(), 3, "removed: {left:?}");
    assert!(!left.contains(&agent(&net, 3)));

    // Joining again after the removal makes a new membership, which counts.
    let _: () = net.call(3, "project", "join", ()).await;
    assert!(members(&net, 3).await.contains(&agent(&net, 3)), "at once");
    net.settle().await;
    let back = members(&net, 0).await;
    assert_eq!(back.len(), 4, "rejoined: {back:?}");
    net.shut_down().await;
}

#[tokio::test(flavor = "multi_thread")]
async fn a_closed_community_lives_in_its_own_network() {
    let net = Net::with_charter(
        2,
        1,
        "private.community",
        scope("community", "Brunswick", "closed"),
    )
    .await;
    assert_eq!(members(&net, 1).await.len(), 2);
    let open: Result<ActionHash, String> = net
        .try_call(
            0,
            "project",
            "create_charter",
            scope("community", "Coburg", "open"),
        )
        .await;
    assert!(
        open.is_err(),
        "only closed communities in a private network"
    );

    // A member lists their private event for every member; nobody lists someone else's
    // event, and public seeds aren't listed (ADR 0069).
    let key = |i: usize| holo_hash::AgentPubKeyB64::from(agent(&net, i)).to_string();
    let event = format!("{}.private.street-party", key(1));
    let _: () = net
        .call(1, "project", "add_scope_item", event.clone())
        .await;
    for seed in [
        format!("{}.organized.not-mine", key(0)),
        format!("{}.public-project", key(1)),
    ] {
        let refused: Result<(), String> = net.try_call(1, "project", "add_scope_item", seed).await;
        assert!(refused.is_err(), "{refused:?}");
    }
    net.settle().await;
    let listed: Vec<ScopeItem> = net.call(0, "project", "scope_items", ()).await;
    assert_eq!(listed.len(), 1, "{listed:?}");
    assert_eq!(listed[0].seed, event);
    assert_eq!(listed[0].author, agent(&net, 1));
    net.shut_down().await;
}

const PLATFORM_DESCRIPTION: &str = "The channel for the whole network. Follow it to see platform-wide projects, events, and governance.";

/// The Platform channel (ADR 0095): a fixed scope with web's description, written by whoever
/// first follows it, that takes no proposals.
#[tokio::test(flavor = "multi_thread")]
async fn the_platform_channel_is_fixed() {
    let platform = Charter {
        description: PLATFORM_DESCRIPTION.into(),
        ..scope("channel", "platform", "open")
    };
    let net = Net::with_charter(2, 2, "platform", platform).await;
    assert_eq!(members(&net, 1).await.len(), 2);
    for bad in [
        scope("channel", "platform", "open"),
        Charter {
            tags: vec!["#food".into()],
            description: PLATFORM_DESCRIPTION.into(),
            ..scope("channel", "platform", "open")
        },
    ] {
        let refused: Result<ActionHash, String> =
            net.try_call(0, "project", "create_charter", bad).await;
        assert!(refused.is_err(), "only web's charter: {refused:?}");
    }
    // Its name is fixed (tags use it); its description, pictures and pins take votes (ADR 0148,
    // tested in pins.rs).
    let edit = ProposalKind::Edit {
        title: Some("Mine now".into()),
        description: None,
        location: None,
    };
    let proposed: Result<ActionHash, String> = net.try_call(0, "governance", "propose", edit).await;
    assert!(proposed.is_err(), "the Platform channel keeps its name");
    net.shut_down().await;
}
