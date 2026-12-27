//! M3 governance: Proposal → Vote → Outcome, applied at read time with standing checks
//! (ADR 0033).

use holochain::prelude::*;
use serde::{Deserialize, Serialize};

mod common;

use common::net::{Charter, Net};

#[derive(Serialize, Deserialize, Debug, Clone, PartialEq)]
enum ProposalKind {
    Edit {
        title: Option<String>,
        description: Option<String>,
        location: Option<String>,
    },
    Update {
        body: String,
    },
    Phase {
        to: String,
        plan: Option<ActionHash>,
        reason: String,
    },
}

#[derive(Serialize, Deserialize, Debug, Clone, Copy, PartialEq, Eq)]
enum VoteChoice {
    Yes,
    No,
    Neutral,
}

#[derive(Serialize, Debug)]
struct VoteInput {
    proposal: ActionHash,
    choice: VoteChoice,
}

#[derive(Deserialize, Debug, PartialEq, Eq)]
enum Verdict {
    Passed,
    Rejected,
    Open,
}

#[derive(Deserialize, Debug)]
struct ProposalView {
    id: ActionHash,
    yes: u32,
    no: u32,
    required: u32,
    status: Verdict,
    population: u32,
    missing: u32,
}

#[derive(Deserialize, Debug)]
struct ProjectView {
    charter: Option<Charter>,
    phase: String,
    stage: String,
}

fn rename(title: &str) -> ProposalKind {
    ProposalKind::Edit {
        title: Some(title.into()),
        description: None,
        location: None,
    }
}

async fn vote(
    net: &Net,
    i: usize,
    proposal: &ActionHash,
    choice: VoteChoice,
) -> Result<ActionHash, String> {
    net.try_call(
        i,
        "governance",
        "vote",
        VoteInput {
            proposal: proposal.clone(),
            choice,
        },
    )
    .await
}

async fn project(net: &Net, i: usize) -> ProjectView {
    let view: Option<ProjectView> = net.call(i, "project", "get_project", ()).await;
    view.expect("project view")
}

#[tokio::test(flavor = "multi_thread")]
async fn an_edit_passes_with_enough_yes_votes_and_applies() {
    let net = Net::new(2, 2, "edit").await;
    let id: ActionHash = net
        .call(0, "governance", "propose", rename("Garden co-op"))
        .await;
    net.settle().await;

    let open: Vec<ProposalView> = net.call(1, "governance", "list_proposals", ()).await;
    assert_eq!(
        (open[0].yes, open[0].required, &open[0].status),
        (1, 2, &Verdict::Open),
        "proposer's Yes counts"
    );
    vote(&net, 0, &id, VoteChoice::Yes).await.expect("vote");
    let open: Vec<ProposalView> = net.call(0, "governance", "list_proposals", ()).await;
    assert_eq!(open[0].yes, 1, "one vote per person");

    vote(&net, 1, &id, VoteChoice::Yes).await.expect("vote");
    net.settle().await;
    for i in 0..2 {
        let view = project(&net, i).await;
        assert_eq!(view.charter.map(|c| c.title), Some("Garden co-op".into()));
    }
    net.shut_down().await;
}

#[tokio::test(flavor = "multi_thread")]
async fn rejected_proposals_change_nothing_and_new_members_vote() {
    // Agents 0 and 1 are founders (Full); agent 2 is New, which carries no weight.
    let net = Net::new(3, 2, "reject").await;
    let rejected: ActionHash = net.call(0, "governance", "propose", rename("Nope")).await;
    net.settle().await;
    for agent in [1, 2] {
        vote(&net, agent, &rejected, VoteChoice::No)
            .await
            .expect("vote");
    }
    net.settle().await;
    // The last voter may not have seen every vote; anyone closes a settled proposal.
    let _: Option<ActionHash> = net
        .call(0, "governance", "close_proposal", rejected.clone())
        .await;
    net.settle().await;
    let list: Vec<ProposalView> = net.call(0, "governance", "list_proposals", ()).await;
    let closed = list.iter().find(|p| p.id == rejected).expect("listed");
    assert_eq!((closed.no, &closed.status), (2, &Verdict::Rejected));

    // A New member proposes and votes like anyone (ADR 0118), and counts in the snapshot.
    let newcomer: ActionHash = net
        .call(2, "governance", "propose", rename("Newcomer"))
        .await;
    net.settle().await;
    let list: Vec<ProposalView> = net.call(0, "governance", "list_proposals", ()).await;
    let open = list.iter().find(|p| p.id == newcomer).expect("listed");
    assert_eq!(
        (open.yes, open.population, open.missing),
        (1, 3, 0),
        "a New member's proposal carries their yes, and all three members count"
    );
    for agent in [0, 1] {
        vote(&net, agent, &newcomer, VoteChoice::No)
            .await
            .expect("vote");
    }
    net.settle().await;
    let _: Option<ActionHash> = net
        .call(0, "governance", "close_proposal", newcomer.clone())
        .await;
    net.settle().await;
    let list: Vec<ProposalView> = net.call(0, "governance", "list_proposals", ()).await;
    let closed = list.iter().find(|p| p.id == newcomer).expect("listed");
    assert_eq!((closed.no, &closed.status), (2, &Verdict::Rejected));
    assert_eq!(
        project(&net, 1).await.charter.map(|c| c.title),
        Some("Garden".into())
    );
    net.shut_down().await;
}

#[tokio::test(flavor = "multi_thread")]
async fn leaving_proposal_needs_demand_then_a_vote() {
    let net = Net::new(2, 2, "phase").await;
    let to_plan = ProposalKind::Phase {
        to: "phase-2".into(),
        plan: None,
        reason: "The plan is ready.".into(),
    };
    let early: Result<ActionHash, String> = net
        .try_call(0, "governance", "propose", to_plan.clone())
        .await;
    assert!(early.is_err(), "no demand signals yet");
    let skip: Result<ActionHash, String> = net
        .try_call(
            0,
            "governance",
            "propose",
            ProposalKind::Phase {
                to: "phase-5".into(),
                plan: None,
                reason: "The plan is ready.".into(),
            },
        )
        .await;
    assert!(skip.is_err(), "phases move one step at a time");
    let blank: Result<ActionHash, String> = net
        .try_call(
            0,
            "governance",
            "propose",
            ProposalKind::Phase {
                to: "phase-2".into(),
                plan: None,
                reason: " ".into(),
            },
        )
        .await;
    assert!(
        blank.is_err(),
        "web asks for a reason for every phase change"
    );

    net.demand_all().await;
    let id: ActionHash = net.call(0, "governance", "propose", to_plan).await;
    net.settle().await;
    vote(&net, 1, &id, VoteChoice::Yes).await.expect("vote");
    net.settle().await;
    let view = project(&net, 0).await;
    assert_eq!(
        (view.phase.as_str(), view.stage.as_str()),
        ("phase-2", "Plan")
    );
    net.shut_down().await;
}
