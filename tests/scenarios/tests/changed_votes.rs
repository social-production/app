//! A vote can be changed until its decision is made (ADR 0191).

use std::time::Duration;

use holochain::prelude::*;
use sp_governance::plans::PlanKind;
use sp_governance::votes::MAX_CHANGES;

mod common;

use common::net::Net;
use common::plans::{Plan, PlanBoard, PlanStage, ProposalKind};
use common::votes::{agreed, close, my_vote, propose, seen, try_vote, vote};

const ALL: [usize; 3] = [0, 1, 2];

#[tokio::test(flavor = "multi_thread")]
async fn a_vote_changes_until_the_decision_is_made() {
    let net = Net::new(3, 3, "changes").await;
    let id = propose(&net, 0, "The beds are dug.").await;
    net.settle().await;

    // Yes, no, and yes again; each time everybody counts only the last.
    let first = vote(&net, 1, &id, "Yes").await;
    assert_eq!(my_vote(&net, 1, &id).await.as_deref(), Some("Yes"));
    let again = vote(&net, 1, &id, "Yes").await;
    assert_eq!(first, again, "saying the same again writes nothing");
    vote(&net, 1, &id, "No").await;
    agreed(&net, &ALL, &id, |s| s.is() == (1, 1, "Open")).await;
    vote(&net, 1, &id, "Yes").await;
    agreed(&net, &ALL, &id, |s| s.is() == (2, 0, "Open")).await;
    vote(&net, 1, &id, "No").await;
    agreed(&net, &ALL, &id, |s| s.is() == (1, 1, "Open")).await;

    // The vote that settles it is somebody changing theirs: then it is made, for them too.
    vote(&net, 2, &id, "Neutral").await;
    let open = agreed(&net, &ALL, &id, |s| s.neutral == 1).await;
    assert_eq!(open.is(), (1, 1, "Open"));
    vote(&net, 2, &id, "Yes").await;
    let passed = agreed(&net, &ALL, &id, |s| s.status == "Passed").await;
    assert_eq!(passed.is(), (2, 1, "Passed"));
    for i in ALL {
        let late = try_vote(&net, i, &id, "Neutral").await;
        assert!(late.expect_err("locked").contains("vote has closed"));
    }
    // An app that didn't hear its vote arrive sends it again: that is no failure.
    vote(&net, 1, &id, "No").await;
    vote(&net, 2, &id, "Yes").await;
    assert_eq!(seen(&net, 1, &id).await, passed, "nothing moved");

    // One person can change a vote only so often, and their last one stays.
    let id = propose(&net, 0, "The shed is full.").await;
    net.settle().await;
    vote(&net, 1, &id, "Yes").await;
    for n in 0..MAX_CHANGES {
        vote(&net, 1, &id, if n % 2 == 0 { "No" } else { "Yes" }).await;
    }
    let more = try_vote(&net, 1, &id, "No").await;
    assert!(more.expect_err("limit").contains("as often as you can"));
    agreed(&net, &ALL, &id, |s| s.is() == (2, 0, "Open")).await;
    net.shut_down().await;
}

/// Someone changes their vote while somebody else's vote closes the decision. Whichever came
/// first, everybody ends with the same result, and it is what the votes it counts say.
#[tokio::test(flavor = "multi_thread")]
async fn a_vote_changed_as_the_decision_is_made_ends_the_same_for_everybody() {
    let net = Net::new(3, 3, "at-once").await;
    for turn in 0..4 {
        let id = propose(&net, 0, &format!("News {turn}")).await;
        net.settle().await;
        vote(&net, 1, &id, "No").await;
        net.settle().await;
        // With this no, two of three are against. With the change, two of three are for. The change
        // starts a little later each turn: too soon to have heard, at first, and then too late.
        let change = async {
            tokio::time::sleep(Duration::from_millis(turn * 700)).await;
            try_vote(&net, 1, &id, "Yes").await
        };
        let (changed, _) = tokio::join!(change, vote(&net, 2, &id, "No"));
        net.settle().await;
        for i in ALL {
            close(&net, i, &id).await;
        }
        net.settle().await;
        let end = agreed(&net, &ALL, &id, |s| s.status != "Open").await;
        eprintln!("turn {turn}: changed in time: {}, {end:?}", changed.is_ok());
        assert!(
            matches!(end.is(), (2, 1, "Passed") | (1, 2, "Rejected")),
            "{end:?}"
        );
        // The change came too late to be written, so it can't have counted.
        assert!(changed.is_ok() || end.status == "Rejected", "{end:?}");
    }
    net.shut_down().await;
}

fn plan(title: &str) -> ProposalKind {
    ProposalKind::Plan(Plan {
        kind: PlanKind::Production,
        title: title.into(),
        description: "Six raised beds by the gate.".into(),
        demand_note: "Covers everyone who asked.".into(),
        subtype: Some("standard".into()),
        repository_url: None,
        location: Some("Allotment 4".into()),
        recipients: None,
        stages: vec![PlanStage {
            title: "Build".into(),
            details: "Cut and fill the beds.".into(),
            start_date: None,
            end_date: None,
        }],
        schedule: None,
        requests: None,
    })
}

#[tokio::test(flavor = "multi_thread")]
async fn changing_a_vote_on_one_plan_leaves_the_others_alone() {
    let net = Net::new(3, 3, "plans").await;
    net.demand_all().await;
    let to_plan = ProposalKind::Phase {
        to: "phase-2".into(),
        plan: None,
        reason: "Enough people want it.".into(),
    };
    let id: ActionHash = net.call(0, "governance", "propose", to_plan).await;
    net.settle().await;
    for i in [1, 2] {
        vote(&net, i, &id, "Yes").await;
        net.settle().await;
    }
    let wood: ActionHash = net.call(0, "governance", "propose", plan("Wood")).await;
    let brick: ActionHash = net.call(0, "governance", "propose", plan("Brick")).await;
    net.settle().await;
    for id in [&wood, &brick] {
        vote(&net, 1, id, "Yes").await;
    }
    vote(&net, 1, &wood, "No").await;
    net.settle().await;
    for i in [0, 2] {
        for id in [&wood, &brick] {
            vote(&net, i, id, "Yes").await;
        }
        net.settle().await;
    }
    for i in ALL {
        let board: PlanBoard = net.call(i, "governance", "list_plans", ()).await;
        let yes = |id| {
            board
                .plans
                .iter()
                .find(|p| &p.id == id)
                .map(|p| p.tally.yes)
        };
        assert_eq!((yes(&wood), yes(&brick)), (Some(2), Some(3)), "agent {i}");
        assert!(board.plans.iter().all(|p| p.approved));
        assert_eq!(board.gate_leader.as_ref(), Some(&brick), "more are for it");
    }
    net.shut_down().await;
}
