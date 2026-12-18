//! Holding bodies (ADR 0136): a body applies with the holding agreement, the network marks it
//! Support or Oppose (a newer mark replaces the older), and its purchasers change hands: any
//! purchaser adds, only the founder removes or hands the founder role over. Approval is a
//! standing vote: until enough people support it, a body holds nothing (no assets recorded to
//! it, none transferred to it); once they do, it does, and a purchaser opens its asset
//! management project. Its payment details (ADR 0139) show only once it is approved, survive
//! purchaser changes, and any purchaser replaces them.

use holochain::prelude::*;
use serde::Serialize;

mod common;

use common::assets::{
    Asset, BodyView, HoldingBody, InsuranceInput, ListingInput, MarkInput, Motion, PayInput,
    ProposalKind, PurchaserInput, Source,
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
        pay: Some("https://pay.example.org/northside".into()),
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
    assert_eq!(
        view(&net, 1, &id).await.pay,
        None,
        "a pending body shows no way to pay"
    );
    holds(&net, &id, false).await;
    let listing = am_listing(&net, 2).await;
    opens(&net, 0, &id, &listing, Some("approves")).await;
    marks(&net, &id).await;
    purchasers(&net, &id).await;
    pays(&net, &id).await;
    holds(&net, &id, true).await;
    project(&net, &id, &listing).await;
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

/// The details survived the purchaser changes; a non-purchaser can't replace them, a purchaser
/// can.
async fn pays(net: &Net, id: &ActionHash) {
    let v = view(net, 2, id).await;
    assert_eq!(v.pay.as_deref(), Some("https://pay.example.org/northside"));
    let new = |pay: &str| PayInput {
        body: id.clone(),
        pay: Some(pay.into()),
    };
    let r: Result<ActionHash, _> =
        holding(net, 0, "set_holding_pay", new("https://x.example")).await;
    assert!(
        r.is_err(),
        "a removed purchaser can't change the payment details"
    );
    done(net, 2, "set_holding_pay", new("BSB 063-000 Acc 1234 5678")).await;
    let v = view(net, 1, id).await;
    assert_eq!(v.pay.as_deref(), Some("BSB 063-000 Acc 1234 5678"));
    assert_eq!(
        v.purchasers.len(),
        2,
        "setting payment details changes nobody"
    );
    insures(net, id).await;
}

/// The insurance line: a purchaser sets it, a removed one can't, and it survives other changes.
async fn insures(net: &Net, id: &ActionHash) {
    let line = |s: &str| InsuranceInput {
        body: id.clone(),
        insurance: Some(s.into()),
    };
    let r: Result<ActionHash, _> = holding(net, 0, "set_holding_insurance", line("Nothing")).await;
    assert!(r.is_err(), "a removed purchaser can't set the insurance");
    done(
        net,
        1,
        "set_holding_insurance",
        line("Public liability, renews March"),
    )
    .await;
    let v = view(net, 2, id).await;
    assert_eq!(
        v.insurance.as_deref(),
        Some("Public liability, renews March")
    );
    assert_eq!(
        v.pay.as_deref(),
        Some("BSB 063-000 Acc 1234 5678"),
        "the insurance line keeps the payment details"
    );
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

/// An asset management project's listing, written by agent `i`.
async fn am_listing(net: &Net, i: usize) -> ActionHash {
    let me = holo_hash::AgentPubKeyB64::from(net.cells[i].0.agent_pubkey().clone());
    let input = ListingInput {
        network_seed: format!("{me}.space.northside-assets"),
        title: "Northside Commons assets".into(),
        summary: "Looking after Northside Commons' tools and spaces.".into(),
        mode: "collective-service".into(),
        subtype: "asset-management".into(),
        location_label: String::new(),
        phase: "Proposal".into(),
        tags: Vec::new(),
    };
    let zome = net.cells[i].0.zome("identity");
    let id: ActionHash = Box::pin(net.conductors[i].call(&zome, "create_listing", input)).await;
    net.settle().await;
    id
}

/// Agent `i` opens the body's project; `refused` is part of the reason it must give.
async fn opens(
    net: &Net,
    i: usize,
    body: &ActionHash,
    listing: &ActionHash,
    refused: Option<&str>,
) {
    let input = OpenProject {
        body: body.clone(),
        listing: listing.clone(),
    };
    let r: Result<ActionHash, _> = holding(net, i, "open_holding_project", input).await;
    match (r, refused) {
        (Ok(_), None) => net.settle().await,
        (Err(why), Some(part)) => assert!(why.contains(part), "{why}"),
        (r, _) => panic!("agent {i} opening the project: {r:?}"),
    }
}

/// Once approved: a former purchaser can't open it, a purchaser does, and only once.
async fn project(net: &Net, body: &ActionHash, listing: &ActionHash) {
    opens(net, 0, body, listing, Some("purchasers")).await;
    opens(net, 2, body, listing, None).await;
    assert_eq!(view(net, 1, body).await.project.as_ref(), Some(listing));
    opens(net, 1, body, listing, Some("already open")).await;
}

#[derive(Serialize, Debug)]
struct OpenProject {
    body: ActionHash,
    listing: ActionHash,
}
