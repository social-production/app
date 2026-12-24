//! ADR 0131/0146: a project moved to a new network opens there, for its creator and for
//! another member, with its creator and title intact. Found by the local-seed update test:
//! reading a moved charter looked up its proof with a strict fetch that aborted the call.

use holo_hash::AgentPubKeyB64;
use holochain::prelude::*;
use holochain::sweettest::{await_consistency, SweetAgents, SweetCell, SweetConductorBatch};
use serde::{Deserialize, Serialize};

mod common;

use common::migrate::{export, import};
use common::votes::{news, Seen, VoteInput};

#[derive(Serialize, Deserialize, Debug, Clone)]
struct Charter {
    title: String,
    description: String,
    mode: String,
    subtype: String,
    location_label: String,
    phase: String,
    tags: Vec<String>,
}

#[derive(Deserialize, Debug)]
struct ProjectView {
    creator: AgentPubKey,
    charter: Option<Charter>,
    members: Vec<AgentPubKey>,
}

fn charter() -> Charter {
    Charter {
        title: "Tool library".into(),
        description: "Lend tools between neighbours.".into(),
        mode: "productive".into(),
        subtype: "standard".into(),
        location_label: "Melbourne".into(),
        phase: String::new(),
        tags: vec!["tools".into()],
    }
}

async fn vote(
    conductors: &SweetConductorBatch,
    i: usize,
    cell: &SweetCell,
    proposal: &ActionHash,
    choice: &str,
) {
    let input = VoteInput {
        proposal: proposal.clone(),
        choice,
    };
    let _: ActionHash = conductors[i]
        .call(&cell.zome("governance"), "vote", input)
        .await;
}

/// A decision Ann changed her vote on, there and back, and that waits for Bob (ADR 0191).
async fn half_decided(conductors: &SweetConductorBatch, before: &[SweetCell]) {
    let id: ActionHash = conductors[0]
        .call(
            &before[0].zome("governance"),
            "propose",
            news("New shelves."),
        )
        .await;
    for choice in ["Neutral", "Yes"] {
        vote(conductors, 0, &before[0], &id, choice).await;
    }
    await_consistency(before).await.expect("consistency");
    vote(conductors, 1, &before[1], &id, "Neutral").await;
    await_consistency(before).await.expect("consistency");
}

/// In the new network the same votes count, and Bob can still change his.
async fn decided(conductors: &SweetConductorBatch, after: &[SweetCell]) {
    let mut listed: Vec<Seen> = Vec::new();
    for i in 0..2 {
        listed = conductors[i]
            .call(&after[i].zome("governance"), "list_proposals", ())
            .await;
        assert_eq!(listed.len(), 1);
        assert_eq!(listed[0].is(), (1, 0, "Open"), "agent {i}");
        assert_eq!(listed[0].neutral, 1, "agent {i}");
    }
    vote(conductors, 1, &after[1], &listed[0].id, "Yes").await;
    await_consistency(after).await.expect("consistency");
    for i in 0..2 {
        let now: Vec<Seen> = conductors[i]
            .call(&after[i].zome("governance"), "list_proposals", ())
            .await;
        assert_eq!(now[0].is(), (2, 0, "Passed"), "agent {i}");
        assert_eq!(now[0].neutral, 0, "agent {i}");
    }
}

#[tokio::test(flavor = "multi_thread")]
async fn a_moved_project_opens_for_its_members() {
    let mut conductors = SweetConductorBatch::standard(2).await;
    let agents = [
        SweetAgents::one(conductors[0].keystore()).await,
        SweetAgents::one(conductors[1].keystore()).await,
    ];
    let ann_b64 = AgentPubKeyB64::from(agents[0].clone());
    let old = common::dna_with("project", format!("{ann_b64}.tools")).await;
    let new = common::dna_with("project", format!("{ann_b64}.tools.after")).await;
    let (mut before, mut after) = (Vec::new(), Vec::new());
    for (i, agent) in agents.iter().enumerate() {
        let app = conductors[i]
            .setup_app_for_agent("old", agent.clone(), std::slice::from_ref(&old))
            .await
            .expect("old app");
        before.push(app.into_cells().remove(0));
        let app = conductors[i]
            .setup_app_for_agent("new", agent.clone(), std::slice::from_ref(&new))
            .await
            .expect("new app");
        after.push(app.into_cells().remove(0));
    }
    conductors.exchange_peer_info().await;

    let _: ActionHash = conductors[0]
        .call(&before[0].zome("project"), "create_charter", charter())
        .await;
    await_consistency(&before).await.expect("consistency");
    let _: () = conductors[1]
        .call(&before[1].zome("project"), "join", ())
        .await;
    await_consistency(&before).await.expect("consistency");
    half_decided(&conductors, &before).await;

    for i in 0..2 {
        let mine = export(&conductors, i, &before[i]).await;
        let records = mine.records.clone();
        let report = Box::pin(import(&conductors, i, &after[i], &mine, records)).await;
        assert!(
            report.waiting.is_empty(),
            "agent {i} waits on {:?}",
            report.waiting
        );
        assert!(!report.moved.is_empty(), "agent {i} moved nothing");
        await_consistency(&after).await.expect("consistency");
    }
    await_consistency(&after).await.expect("consistency");

    for i in 0..2 {
        let seen: ProjectView = conductors[i]
            .call(&after[i].zome("project"), "get_project", ())
            .await;
        assert_eq!(seen.creator, agents[0], "agent {i} sees Ann as the creator");
        assert_eq!(
            seen.charter.map(|c| c.title).as_deref(),
            Some("Tool library")
        );
        assert_eq!(seen.members.len(), 2, "agent {i} sees both members");
    }
    decided(&conductors, &after).await;
    common::shut_down(conductors).await;
}
