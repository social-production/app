//! Distribution rules (ADR 0141): a distribution plan carries its rule; people join a standing
//! interest list; a hand-out activity on the plan's stage draws from it the same way on every
//! node, and whoever hands out ticks people off, which takes them off the list.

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
    waiting: usize,
    on_list: bool,
    hand_out: Option<HandOut>,
    order: Vec<AgentPubKey>,
    given: usize,
    decided: bool,
    received: Vec<AgentPubKey>,
}

#[derive(Deserialize, Debug, PartialEq)]
struct HandOut {
    activity: ActionHash,
}

#[derive(Serialize, Debug)]
struct NewActivity {
    title: String,
    starts_at: Timestamp,
    ends_at: Timestamp,
    online: bool,
    place: String,
    meeting_url: Option<String>,
    note: String,
    plan_stage: Option<String>,
    roles: Vec<()>,
}

#[derive(Serialize, Debug)]
struct HandOverInput {
    activity: ActionHash,
    agent: AgentPubKey,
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

/// A lottery of two boxes each hand-out, with a hand-out stage.
fn lottery() -> Propose {
    let mut p = plan(PlanKind::Distribution, "Veggie boxes");
    p.stages[0].title = "Saturday hand-out".into();
    Propose::Plan(RulePlan {
        plan: p,
        distribution: Distribution {
            rule: "lottery".into(),
            item: "Veggie boxes".into(),
            quantity: Some(2),
            rotation: true,
        },
    })
}

fn in_secs(secs: i64) -> Timestamp {
    Timestamp::from_micros(Timestamp::now().as_micros() + secs * 1_000_000)
}

fn hand_out(stage: Option<&str>, starts: i64) -> NewActivity {
    NewActivity {
        title: "Saturday hand-out".into(),
        starts_at: in_secs(starts),
        ends_at: in_secs(starts + 3600),
        online: false,
        place: "Allotment 4 gate".into(),
        meeting_url: None,
        note: "Bring a bag.".into(),
        plan_stage: stage.map(str::to_string),
        roles: vec![],
    }
}

async fn tick(net: &Net, i: usize, activity: &ActionHash, agent: &AgentPubKey) -> bool {
    let input = HandOverInput {
        activity: activity.clone(),
        agent: agent.clone(),
    };
    net.try_call::<_, ActionHash>(i, "governance", "hand_over", input)
        .await
        .is_ok()
}

async fn view(net: &Net, i: usize, plan: &ActionHash) -> View {
    let v: Option<View> = net
        .call(i, "governance", "distribution", plan.clone())
        .await;
    v.expect("a plan with a rule")
}

#[tokio::test(flavor = "multi_thread")]
async fn a_hand_out_draws_from_the_list_and_ticks_people_off() {
    let net = into_distribution().await;
    let id: ActionHash = net.call(0, "governance", "propose", lottery()).await;
    net.settle().await;
    let early = net
        .try_call::<_, ActionHash>(1, "governance", "claim_share", id.clone())
        .await;
    assert!(early.is_err(), "the list opens once the plan is approved");
    pass(&net, &id).await;

    step("the list", async {
        for i in 0..3 {
            let _: ActionHash = net.call(i, "governance", "claim_share", id.clone()).await;
        }
        let twice = net
            .try_call::<_, ActionHash>(2, "governance", "claim_share", id.clone())
            .await;
        assert!(twice.is_err(), "once on the list");
        let () = net
            .call(2, "governance", "withdraw_share", id.clone())
            .await;
        net.settle().await;
        let left = view(&net, 2, &id).await;
        assert!(left.approved && !left.on_list && left.hand_out.is_none());
        assert_eq!(left.waiting, 2, "leaving takes you off");
        let _: ActionHash = net.call(2, "governance", "claim_share", id.clone()).await;
        net.settle().await;
    })
    .await;

    step("phase-5", move_citing(&net, "phase-5", Some(id.clone()))).await;
    let starts = 180;
    let (activity, other) = step("hand-out planned", async {
        let a: ActionHash = net
            .call(
                0,
                "activities",
                "create_activity",
                hand_out(Some("distribution:0"), starts),
            )
            .await;
        let b: ActionHash = net
            .call(
                0,
                "activities",
                "create_activity",
                hand_out(Some("production:0"), starts),
            )
            .await;
        net.settle().await;
        (a, b)
    })
    .await;
    let me1 = net.cells[1].1.agent_pubkey().clone();
    assert!(
        !tick(&net, 0, &activity, &me1).await,
        "not before the hand-out starts"
    );
    let upcoming = view(&net, 1, &id).await;
    assert!(!upcoming.decided);
    assert_eq!(
        upcoming.hand_out.map(|h| h.activity),
        Some(activity.clone())
    );

    tokio::time::sleep(Duration::from_secs(u64::try_from(starts).unwrap_or(0) + 3)).await;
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
    let winner = drawn[0].order[0].clone();
    assert!(
        !tick(&net, 0, &other, &winner).await,
        "only a hand-out ticks people off"
    );
    assert!(tick(&net, 0, &activity, &winner).await);
    net.settle().await;
    let after = view(&net, 1, &id).await;
    assert_eq!(after.received, vec![winner.clone()]);
    assert_eq!(after.waiting, 2, "who received one leaves the list");
    assert_eq!(
        after.order, drawn[0].order,
        "the hand-out's draw stays as it was"
    );
    net.shut_down().await;
}
