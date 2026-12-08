//! Distribution rules (ADR 0141): a distribution plan carries its rule; nothing is shared until
//! the project moves into Activity citing it; then people claim a share while the rule takes
//! claims, and after the draw every member's node works out the same winners.

use std::time::Duration;

use holochain::prelude::*;
use serde::{Deserialize, Serialize};
use sp_governance::plans::PlanKind;

mod common;

use common::net::Net;
use common::plans::{Plan, PlanStage, ProposalKind, VoteInput};
use common::steps::step;

#[derive(Serialize, Debug, Clone)]
struct Distribution {
    rule: String,
    item: String,
    quantity: Option<u32>,
    closes_after: Option<u32>,
    draw_after: Option<u32>,
    rotation: bool,
}

/// The `Plan` mirror plus its distribution rule.
#[derive(Serialize, Debug, Clone)]
struct RulePlan {
    #[serde(flatten)]
    plan: Plan,
    distribution: Distribution,
}

#[derive(Serialize, Debug, Clone)]
enum Propose {
    Plan(RulePlan),
}

#[derive(Deserialize, Debug, PartialEq)]
struct View {
    approved: bool,
    active: bool,
    started: Option<Timestamp>,
    order: Vec<AgentPubKey>,
    given: usize,
    decided: bool,
    claimed: bool,
}

fn plan(kind: PlanKind, title: &str) -> Plan {
    Plan {
        kind,
        title: title.into(),
        description: "Boxes from the beds by the gate.".into(),
        demand_note: "Covers everyone who asked.".into(),
        subtype: (kind == PlanKind::Production).then(|| "standard".into()),
        repository_url: None,
        location: Some("Allotment 4".into()),
        recipients: None,
        stages: vec![PlanStage {
            title: "Share".into(),
            details: "Hand the boxes out.".into(),
            start_date: None,
            end_date: None,
        }],
        schedule: None,
        requests: None,
    }
}

async fn pass(net: &Net, proposal: &ActionHash) {
    for i in 0..3 {
        let vote = VoteInput {
            proposal: proposal.clone(),
            choice: "Yes",
        };
        let _ = net
            .try_call::<_, ActionHash>(i, "governance", "vote", vote)
            .await;
        net.settle().await;
    }
}

async fn move_to(net: &Net, to: &str) {
    move_citing(net, to, None).await;
}

async fn move_citing(net: &Net, to: &str, plan: Option<ActionHash>) {
    let kind = ProposalKind::Phase {
        to: to.into(),
        plan,
        reason: "Ready.".into(),
    };
    let id: ActionHash = net.call(0, "governance", "propose", kind).await;
    net.settle().await;
    pass(net, &id).await;
}

/// Three founders take a project to its Distribution Plan phase, each stage its own timed step.
async fn into_distribution() -> Net {
    // Starting the network isn't timed: as in `assets`, it alone can pass 15 min on a busy machine.
    let net = Net::new(3, 3, "distribution").await;
    step("demand", net.demand_all()).await;
    step("phase-2", move_to(&net, "phase-2")).await;
    step("production plan", async {
        let production = ProposalKind::Plan(plan(PlanKind::Production, "Beds"));
        let id: ActionHash = net.call(1, "governance", "propose", production).await;
        net.settle().await;
        pass(&net, &id).await;
    })
    .await;
    step("phase-3", move_to(&net, "phase-3")).await;
    net
}

/// Entries close and the draw `closes` and `draw` minutes after the activity starts.
fn lottery(closes: u32, draw: u32) -> Propose {
    Propose::Plan(RulePlan {
        plan: plan(PlanKind::Distribution, "Veggie boxes"),
        distribution: Distribution {
            rule: "lottery".into(),
            item: "Veggie boxes".into(),
            quantity: Some(2),
            closes_after: Some(closes),
            draw_after: Some(draw),
            rotation: true,
        },
    })
}

async fn view(net: &Net, i: usize, plan: &ActionHash) -> View {
    let v: Option<View> = net
        .call(i, "governance", "distribution", plan.clone())
        .await;
    v.expect("a plan with a rule")
}

#[tokio::test(flavor = "multi_thread")]
async fn a_lottery_opens_with_the_activity_then_draws_the_same_winners_everywhere() {
    let net = into_distribution().await;
    let early = net
        .try_call::<_, ActionHash>(0, "governance", "propose", lottery(3, 1))
        .await;
    assert!(early.is_err(), "the draw comes after entries close");
    let id: ActionHash = net
        .call(0, "governance", "propose", lottery(3, 3))
        .await;
    net.settle().await;
    pass(&net, &id).await;

    step("not before the activity", async {
        let soon = view(&net, 1, &id).await;
        assert!(soon.approved && !soon.active && soon.started.is_none());
        let before = net
            .try_call::<_, ActionHash>(1, "governance", "claim_share", id.clone())
            .await;
        assert!(before.is_err(), "nothing is shared before it is made");
    })
    .await;
    step("phase-5", move_citing(&net, "phase-5", Some(id.clone()))).await;
    let started = view(&net, 0, &id).await.started.expect("the activity started");

    step("entries", async {
        for i in 0..3 {
            let _: ActionHash = net.call(i, "governance", "claim_share", id.clone()).await;
        }
        let twice = net
            .try_call::<_, ActionHash>(2, "governance", "claim_share", id.clone())
            .await;
        assert!(twice.is_err(), "one claim each");
        let () = net
            .call(2, "governance", "withdraw_share", id.clone())
            .await;
        net.settle().await;
        let open = view(&net, 2, &id).await;
        assert!(open.active && !open.decided && !open.claimed);
        assert_eq!(
            (open.order.len(), open.given),
            (2, 0),
            "a withdrawn entry leaves"
        );
        let _: ActionHash = net.call(2, "governance", "claim_share", id.clone()).await;
        net.settle().await;
    })
    .await;

    let closes = started.as_micros() + 3 * 60_000_000;
    let wait = closes - Timestamp::now().as_micros() + 2_000_000;
    tokio::time::sleep(Duration::from_micros(u64::try_from(wait).unwrap_or(0))).await;
    let late = net
        .try_call::<ActionHash, ()>(0, "governance", "withdraw_share", id.clone())
        .await;
    assert!(late.is_err(), "entries can't be withdrawn once they close");
    let drawn: Vec<View> = vec![
        view(&net, 0, &id).await,
        view(&net, 1, &id).await,
        view(&net, 2, &id).await,
    ];
    assert!(drawn[0].decided);
    assert_eq!((drawn[0].order.len(), drawn[0].given), (3, 2));
    assert!(
        drawn.iter().all(|v| v.order == drawn[0].order),
        "every node draws the same"
    );
    net.shut_down().await;
}
