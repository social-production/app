//! Distribution (ADR 0141, 0142): the plan ticks methods; members confirm a batch; a hand-out
//! draws its list the same way on every node; ticks, disputes, carry-over and use-by.

use std::time::Duration;

use holochain::prelude::*;
use sp_governance::plans::PlanKind;

mod common;

use common::distribution::{
    agent, boxes, hand_out, methods, node_of, pass, plan, view, DisputeInput, GiveInput, Propose,
    RoleInput, UseByInput, View,
};
use common::net::Net;
use common::plans::ProposalKind;
use common::steps::step;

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

/// Node `i` ticks `agent` off at the hand-out `at` (batch, activity).
async fn tick(net: &Net, i: usize, at: &(ActionHash, ActionHash), agent: &AgentPubKey) -> bool {
    let input = GiveInput {
        batch: at.0.clone(),
        activity: at.1.clone(),
        agent: agent.clone(),
        amount: None,
    };
    net.try_call::<_, ActionHash>(i, "governance", "hand_over", input)
        .await
        .is_ok()
}

/// The plan of methods, approved, and the move to Activity citing it.
async fn into_activity(net: &Net) {
    let plan: ActionHash = net.call(0, "governance", "propose", methods()).await;
    net.settle().await;
    pass(net, &plan).await;
    step("phase-5", move_citing(net, "phase-5", Some(plan))).await;
}

/// Node 1 registers two boxes by lottery; nobody joins its list until members confirm it, and
/// a method the plan doesn't allow is refused.
async fn the_batch(net: &Net) -> ActionHash {
    let refused = net
        .try_call::<_, ActionHash>(1, "governance", "propose", boxes("first_come", None))
        .await;
    assert!(refused.is_err(), "only the plan's methods");
    let id: ActionHash = net
        .call(1, "governance", "propose", boxes("lottery", None))
        .await;
    net.settle().await;
    let early = net
        .try_call::<_, ActionHash>(2, "governance", "claim_share", id.clone())
        .await;
    assert!(early.is_err(), "the list opens once members confirm it");
    pass(net, &id).await;
    id
}

/// A confirmed batch with all three nodes on its list (one leaves and rejoins).
async fn the_list(net: &Net) -> ActionHash {
    let id = the_batch(net).await;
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
        let left = view(net, 2, &id).await;
        assert!(!left.gone_off && !left.on_list && left.hand_out.is_none());
        assert_eq!(left.in_stock, 2);
        assert_eq!(left.waiting, 2, "leaving takes you off");
        let _: ActionHash = net.call(2, "governance", "claim_share", id.clone()).await;
        net.settle().await;
    })
    .await;
    id
}

/// A hand-out on the plan's stage (node 0 takes its role) and an activity on another stage.
async fn plan_hand_out(net: &Net, starts: i64) -> (ActionHash, ActionHash) {
    step("hand-out planned", async {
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
        let role = RoleInput {
            activity: a.clone(),
            role: 0,
        };
        let _: ActionHash = net.call(0, "activities", "take_role", role).await;
        net.settle().await;
        (a, b)
    })
    .await
}

#[tokio::test(flavor = "multi_thread")]
async fn a_hand_out_draws_from_the_list_and_ticks_people_off() {
    let net = into_distribution().await;
    into_activity(&net).await;
    let id = the_list(&net).await;
    let starts = 180;
    let (activity, other) = plan_hand_out(&net, starts).await;
    let at = (id.clone(), activity.clone());
    assert!(
        !tick(&net, 0, &at, &agent(&net, 1)).await,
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
    let order = drawn[0].order.clone();
    assert!(
        !tick(&net, 0, &(id.clone(), other), &order[0]).await,
        "only a hand-out ticks people off"
    );
    ticks_and_disputes(&net, &at, &order).await;
    step("next batch", next_batches(&net, &id, &order[2])).await;
    net.shut_down().await;
}

/// Node 0 (the role holder) ticks a winner who disputes it, then ticks themselves; the other
/// winner ticks themselves; whoever missed out finds nothing left.
async fn ticks_and_disputes(net: &Net, at: &(ActionHash, ActionHash), order: &[AgentPubKey]) {
    let me0 = agent(net, 0);
    let a = order[..2]
        .iter()
        .find(|w| **w != me0)
        .expect("a winner besides node 0")
        .clone();
    let b = order[..2]
        .iter()
        .find(|w| **w != a)
        .expect("the other winner")
        .clone();
    let outsider = (1..3)
        .find(|&i| agent(net, i) != a)
        .expect("a node without the role");
    let target = if node_of(net, &order[2]) == outsider {
        &a
    } else {
        &order[2]
    };
    assert!(
        !tick(net, outsider, at, target).await,
        "only a role holder ticks others off"
    );
    assert!(tick(net, 0, at, &a).await);
    net.settle().await;
    let ticked = view(net, 1, &at.0).await;
    assert_eq!(ticked.received, vec![a.clone()]);
    assert_eq!(ticked.waiting, 2, "who received one leaves the list");
    assert_eq!(ticked.order, order, "the hand-out's draw stays as it was");
    disputed_then_self_ticked(net, at, &a, ticked.ticks[0].tick.clone()).await;
    assert!(tick(net, node_of(net, &b), at, &b).await);
    net.settle().await;
    assert!(
        !tick(net, node_of(net, &order[2]), at, &order[2]).await,
        "nothing left for whoever missed out"
    );
    let done = view(net, 2, &at.0).await;
    assert_eq!(
        (done.received.len(), done.waiting, done.left),
        (2, 1, Some(0))
    );
}

/// `a` disputes node 0's tick of them, so they're back on the list; node 0 can't tick them
/// again over it, but they can tick themselves.
async fn disputed_then_self_ticked(
    net: &Net,
    at: &(ActionHash, ActionHash),
    a: &AgentPubKey,
    tick_hash: ActionHash,
) {
    let dispute = DisputeInput {
        activity: at.1.clone(),
        tick: tick_hash,
    };
    let _: ActionHash = net
        .call(node_of(net, a), "governance", "dispute_hand_over", dispute)
        .await;
    net.settle().await;
    let disputed = view(net, 0, &at.0).await;
    assert!(disputed.received.is_empty() && disputed.ticks[0].disputed);
    assert_eq!(
        (disputed.waiting, disputed.ticks[0].who.clone()),
        (3, a.clone())
    );
    assert!(!tick(net, 0, at, a).await, "no re-tick over a dispute");
    assert!(
        tick(net, node_of(net, a), at, a).await,
        "the receiver ticks themselves"
    );
}

/// Whoever missed out is on the list of a batch that follows it, without asking (ADR 0142); a
/// batch past its use-by date is marked gone off, and its list closes.
async fn next_batches(net: &Net, first: &ActionHash, missed: &AgentPubKey) {
    let mut follows = boxes("lottery", None);
    if let Propose::Batch(b) = &mut follows {
        b.follows = Some(first.clone());
    }
    let next: ActionHash = net.call(1, "governance", "propose", follows).await;
    net.settle().await;
    pass(net, &next).await;
    let carried = view(net, node_of(net, missed), &next).await;
    assert!(
        carried.on_list && carried.waiting == 1,
        "carried onto the next batch"
    );
    let id: ActionHash = net
        .call(2, "governance", "propose", boxes("commons", Some(1)))
        .await;
    net.settle().await;
    pass(net, &id).await;
    let gone_off = UseByInput {
        batch: id.clone(),
        gone_off: true,
    };
    let _: ActionHash = net.call(0, "governance", "check_use_by", gone_off).await;
    net.settle().await;
    assert!(view(net, 1, &id).await.gone_off);
}
