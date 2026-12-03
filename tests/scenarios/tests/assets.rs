//! Holding bodies (ADR 0136): a body applies with the holding agreement, the network marks it
//! Support or Oppose (a newer mark replaces the older), and its purchasers change hands: any
//! purchaser adds, only the founder removes or hands the founder role over. Approval is a
//! standing vote: until enough people support it, a body holds nothing (no assets recorded to
//! it, none transferred to it); once they do, it does.

use holochain::prelude::*;
use serde::Serialize;

mod common;

use common::assets::{
    Asset, BodyView, HoldingBody, MarkInput, Motion, ProposalKind, PurchaserInput, Source,
};
use common::net::Net;

fn body() -> HoldingBody {
    HoldingBody {
        legal_name: "Northside Commons Inc.".into(),
        form: "Incorporated association".into(),
        registration: "A0123456B".into(),
        jurisdictions: vec!["AU-VIC".into()],
        agreement: 1,
        constitution: None,
    }
}

async fn holding<I, O>(net: &Net, i: usize, func: &str, payload: I) -> Result<O, String>
where
    I: Serialize + std::fmt::Debug,
    O: serde::de::DeserializeOwned + std::fmt::Debug,
{
    let zome = net.cells[i].0.zome("holding");
    Box::pin(net.conductors[i].call_fallible(&zome, func, payload))
        .await
        .map_err(|e| format!("{e:?}"))
}

/// A call that must succeed; it waits for the network after, since the next one may cite it.
async fn done(net: &Net, i: usize, func: &str, payload: impl Serialize + std::fmt::Debug) {
    let _: ActionHash = holding(net, i, func, payload)
        .await
        .unwrap_or_else(|e| panic!("agent {i}'s {func} failed: {e}"));
    net.settle().await;
}

async fn view(net: &Net, i: usize, id: &ActionHash) -> BodyView {
    let view: Option<BodyView> = holding(net, i, "get_holding", id.clone())
        .await
        .expect("get_holding");
    view.expect("the body is listed")
}

#[tokio::test(flavor = "multi_thread")]
async fn a_holding_body_applies_is_marked_and_changes_purchasers() {
    let net = Net::new(3, 3, "holding").await;
    let mut wrong = body();
    wrong.agreement = 2;
    let refused: Result<ActionHash, _> = holding(&net, 0, "apply_holding", wrong).await;
    assert!(refused.is_err(), "the current agreement must be signed");
    let id: ActionHash = holding(&net, 0, "apply_holding", body())
        .await
        .expect("apply");
    // Marks and purchaser changes cite the body (and the change before), so each waits for it.
    net.settle().await;
    holds(&net, &id, false).await;
    marks(&net, &id).await;
    purchasers(&net, &id).await;
    holds(&net, &id, true).await;
    net.shut_down().await;
}

async fn marks(net: &Net, id: &ActionHash) {
    for (i, mark) in [
        (0, "support"),
        (1, "support"),
        (2, "oppose"),
        (2, "support"),
    ] {
        let input = MarkInput {
            body: id.clone(),
            mark: mark.into(),
        };
        done(net, i, "mark_holding", input).await;
    }
    let v = view(net, 1, id).await;
    assert_eq!(
        (v.support, v.oppose),
        (3, 0),
        "a newer mark replaces the older"
    );
    assert_eq!(
        v.standing, "approved",
        "three of three active people support it"
    );
}

async fn purchasers(net: &Net, id: &ActionHash) {
    let agent = |i: usize| net.cells[i].0.agent_pubkey().clone();
    let change = |c: &str, to: usize| PurchaserInput {
        body: id.clone(),
        change: c.into(),
        agent: agent(to),
    };
    let r: Result<ActionHash, _> = holding(net, 1, "change_purchasers", change("add", 2)).await;
    assert!(r.is_err(), "only a purchaser adds purchasers");
    done(net, 0, "change_purchasers", change("add", 1)).await;
    done(net, 1, "change_purchasers", change("add", 2)).await;
    let r: Result<ActionHash, _> = holding(net, 1, "change_purchasers", change("remove", 2)).await;
    assert!(r.is_err(), "only the founder removes");
    done(net, 0, "change_purchasers", change("hand_over", 1)).await;
    done(net, 1, "change_purchasers", change("remove", 0)).await;
    let v = view(net, 2, id).await;
    assert_eq!(v.founder, agent(1), "the founder role was handed over");
    assert_eq!(v.purchasers, vec![agent(1), agent(2)]);
}

/// Whether the body can be given an asset, directly or by transfer (`approved`). A holder
/// this node can't read yet isn't refused (the directory may lag).
async fn holds(net: &Net, body: &ActionHash, approved: bool) {
    let membership: Option<ActionHash> = net.call(0, "project", "my_membership", ()).await;
    let asset = |holder: &ActionHash| Asset {
        manager: net.space.clone().expect("a commons space"),
        membership: membership.clone().expect("the founder is a member"),
        holder: holder.clone(),
        name: "Circular saw".into(),
        category: "tools".into(),
        counting: "each".into(),
        count: 1,
        unit: None,
        description: String::new(),
        place: None,
        photos: Vec::new(),
        source: Source::Donated,
    };
    let r: Result<ActionHash, _> = net.try_call(0, "assets", "record_asset", asset(body)).await;
    match (&r, approved) {
        (Ok(_), true) => {}
        (Err(why), false) => assert!(why.contains("isn't approved"), "{why}"),
        _ => panic!("recording to a body approved={approved}: {r:?}"),
    }
    let unread = ActionHash::from_raw_36(vec![7; 36]);
    let id: ActionHash = net.call(0, "assets", "record_asset", asset(&unread)).await;
    net.settle().await;
    let move_it = ProposalKind::Asset(Motion::Transfer {
        asset: id,
        to: body.clone(),
    });
    let r: Result<ActionHash, _> = net.try_call(0, "governance", "propose", move_it).await;
    match (&r, approved) {
        (Ok(_), true) => {}
        (Err(why), false) => assert!(why.contains("only an approved holding body"), "{why}"),
        _ => panic!("a transfer to a body approved={approved}: {r:?}"),
    }
}
