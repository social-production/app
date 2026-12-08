//! Funds (ADR 0136): a fund is approved, paid in full (one payment recorded once, a private
//! donor's name sealed), its price lowered and the surplus refunded to the newest donor, bought,
//! and its receipt approved, which makes the asset count; donated goods count once members
//! accept them.

use holochain::prelude::*;

mod common;

use common::assets::{
    Asset, AssetView, Donation, Donor, Fund, FundView, Motion, Owed, ProposalKind, Receipt, Source,
    VoteInput,
};
use common::net::Net;

const DAY_US: i64 = 24 * 60 * 60 * 1_000_000;

struct Setup {
    space: ActionHash,
    membership: ActionHash,
    holder: ActionHash,
}

#[tokio::test(flavor = "multi_thread")]
async fn a_fund_is_approved_paid_bought_and_becomes_an_asset() {
    let net = Net::new(2, 2, "fund").await;
    let m0: Option<ActionHash> = net.call(0, "project", "my_membership", ()).await;
    let s = Setup {
        space: net.space.clone().expect("a commons space"),
        membership: m0.expect("the founder is a member"),
        holder: ActionHash::from_raw_36(vec![7; 36]),
    };
    let (id, newest) = raise(&net, &s).await;
    shrink(&net, &id, newest).await;
    let receipt = buy(&net, &id).await;
    record(&net, &s, id, receipt).await;
    net.shut_down().await;
}

/// Start, approve and fill the fund; returns it and its newest donation.
async fn raise(net: &Net, s: &Setup) -> (ActionHash, ActionHash) {
    let fund = |deadline: i64| Fund {
        space: s.space.clone(),
        membership: s.membership.clone(),
        manager: s.space.clone(),
        holder: s.holder.clone(),
        title: "Seedlings, 200 punnets".into(),
        description: "For planting day.".into(),
        price_link: "https://example.org/seedlings".into(),
        total: 40_000,
        currency: "AUD".into(),
        use_up: true,
        deadline: Timestamp::from_micros(Timestamp::now().as_micros() + deadline),
    };
    let late: Result<ActionHash, _> = net.try_call(0, "assets", "start_fund", fund(-DAY_US)).await;
    assert!(late.is_err(), "a deadline in the past is refused");
    let id: ActionHash = net.call(0, "assets", "start_fund", fund(30 * DAY_US)).await;
    net.settle().await;
    assert_eq!(stage(net).await, ("proposed".into(), "low".into(), 0));
    pass(
        net,
        Motion::Fund {
            fund: id.clone(),
            source: None,
        },
    )
    .await;
    assert_eq!(stage(net).await.0, "raising");
    let me = net.cells[1].1.agent_pubkey().clone();
    pay(net, 1, &id, 30_000, Donor::Named(me.clone()), "pi_1").await;
    let again: Result<ActionHash, _> = net
        .try_call(
            1,
            "assets",
            "record_payment",
            donation(&id, 1, Donor::Named(me), "pi_1"),
        )
        .await;
    assert!(again.is_err(), "one payment is recorded once");
    assert_eq!(stage(net).await, ("raising".into(), "high".into(), 30_000));
    let newest = pay(net, 0, &id, 10_000, Donor::Private(vec![1, 2, 3]), "pi_2").await;
    assert_eq!(stage(net).await, ("buying".into(), "full".into(), 40_000));
    (id, newest)
}

/// The price falls to 350: nothing is owed until members vote to refund the surplus, then the
/// newest donor is owed 50 until the body pays it back.
async fn shrink(net: &Net, id: &ActionHash, newest: ActionHash) {
    let resize = Motion::Resize {
        fund: id.clone(),
        total: 35_000,
        proof: "https://example.org/seedlings-sale".into(),
    };
    pass(net, resize).await;
    let f = fund(net).await;
    assert_eq!((f.total, f.raised, f.owed.len()), (35_000, 40_000, 0));
    let surplus = Motion::Surplus {
        fund: id.clone(),
        to: None,
        reason: "The nursery had a sale.".into(),
    };
    pass(net, surplus).await;
    let owed = Owed {
        donation: newest.clone(),
        amount: 5_000,
    };
    assert_eq!(fund(net).await.owed, vec![owed]);
    let mut back = donation(id, 5_000, Donor::Private(vec![1, 2, 3]), "re_1");
    back.refund_of = Some(newest);
    let _: ActionHash = net.call(0, "assets", "record_payment", back).await;
    net.settle().await;
    let f = fund(net).await;
    assert_eq!(
        (f.raised, f.owed.len(), f.stage.as_str()),
        (35_000, 0, "buying")
    );
}

/// Post the receipt and approve it.
async fn buy(net: &Net, id: &ActionHash) -> ActionHash {
    let receipt = Receipt {
        fund: id.clone(),
        amount: 35_000,
        note: "Nursery invoice".into(),
        files: vec![EntryHash::from_raw_36(vec![3; 36])],
    };
    let receipt: ActionHash = net.call(0, "assets", "post_receipt", receipt).await;
    net.settle().await;
    assert_eq!(stage(net).await.0, "check_receipt");
    pass(
        net,
        Motion::Receipt {
            receipt: receipt.clone(),
        },
    )
    .await;
    assert_eq!(stage(net).await.0, "done");
    assert!(
        fund(net).await.receipt_by.is_some(),
        "the fund names who posted its receipt"
    );
    receipt
}

/// The bought asset counts at once; a donated one after members accept it.
async fn record(net: &Net, s: &Setup, fund: ActionHash, receipt: ActionHash) {
    let asset = |source| Asset {
        manager: s.space.clone(),
        membership: s.membership.clone(),
        holder: s.holder.clone(),
        name: "Seedlings".into(),
        category: "materials".into(),
        counting: "quantity".into(),
        count: 200,
        unit: Some("punnets".into()),
        description: String::new(),
        place: None,
        photos: Vec::new(),
        source,
    };
    let bought = asset(Source::Bought { fund, receipt });
    let _: ActionHash = net.call(0, "assets", "record_asset", bought).await;
    let given: ActionHash = net
        .call(0, "assets", "record_asset", asset(Source::Donated))
        .await;
    net.settle().await;
    let held = statuses(net).await;
    let counted = held.iter().filter(|a| a.status == "held").count();
    assert_eq!(counted, 1, "the bought one counts at once");
    let waits = held.iter().any(|a| a.id == given && a.status == "awaiting");
    assert!(waits, "a donation waits for a vote");
    pass(net, Motion::Accept { asset: given }).await;
    assert!(statuses(net).await.iter().all(|a| a.status == "held"));
}

fn donation(fund: &ActionHash, amount: u64, donor: Donor, reference: &str) -> Donation {
    Donation {
        fund: fund.clone(),
        amount,
        donor,
        reference: reference.into(),
        refund_of: None,
    }
}

async fn pay(
    net: &Net,
    i: usize,
    fund: &ActionHash,
    amount: u64,
    donor: Donor,
    reference: &str,
) -> ActionHash {
    let d = donation(fund, amount, donor, reference);
    let id: ActionHash = net.call(i, "assets", "record_payment", d).await;
    net.settle().await;
    id
}

/// Agent 0 proposes (with its own Yes) and agent 1 votes Yes.
async fn pass(net: &Net, motion: Motion) {
    let id: ActionHash = net
        .call(0, "governance", "propose", ProposalKind::Asset(motion))
        .await;
    net.settle().await;
    let vote = VoteInput {
        proposal: id,
        choice: "Yes".into(),
    };
    let _: ActionHash = net.call(1, "governance", "vote", vote).await;
    net.settle().await;
}

async fn fund(net: &Net) -> FundView {
    let funds: Vec<FundView> = net.call(1, "assets", "funds", ()).await;
    funds.into_iter().next().expect("one fund")
}

async fn stage(net: &Net) -> (String, String, u64) {
    let f = fund(net).await;
    assert!(f.donors <= 2);
    (f.stage, f.band, f.raised)
}

async fn statuses(net: &Net) -> Vec<AssetView> {
    net.call(1, "assets", "inventory", ()).await
}
