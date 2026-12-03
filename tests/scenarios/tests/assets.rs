//! Asset holding (ADR 0136): a holding body applies, the network marks it and its purchasers
//! change hands; a fund is approved, paid in full, bought and receipted into an asset; donated
//! goods count once members accept them.

use holochain::prelude::*;
use serde::{Deserialize, Serialize};

mod common;

use common::net::Net;

const DAY_US: i64 = 24 * 60 * 60 * 1_000_000;

/// Mirrors `holding_integrity::HoldingBody`.
#[derive(Serialize, Debug, Clone)]
struct HoldingBody {
    legal_name: String,
    form: String,
    registration: String,
    jurisdictions: Vec<String>,
    agreement: u32,
    constitution: Option<String>,
}

#[derive(Serialize, Debug)]
struct MarkInput {
    body: ActionHash,
    mark: String,
}

#[derive(Serialize, Debug)]
struct PurchaserInput {
    body: ActionHash,
    change: String,
    agent: AgentPubKey,
}

#[derive(Deserialize, Debug)]
struct BodyView {
    founder: AgentPubKey,
    purchasers: Vec<AgentPubKey>,
    standing: String,
    support: u32,
    oppose: u32,
}

/// Mirrors `project_integrity::{Fund, Donation, Donor, Receipt, Asset, AssetSource, AssetMotion}`.
#[derive(Serialize, Debug)]
struct Fund {
    space: ActionHash,
    membership: ActionHash,
    manager: ActionHash,
    holder: ActionHash,
    title: String,
    description: String,
    price_link: String,
    total: u64,
    currency: String,
    use_up: bool,
    deadline: Timestamp,
}

#[derive(Serialize, Debug)]
enum Donor {
    Named(AgentPubKey),
    Private(#[serde(with = "serde_bytes")] Vec<u8>),
}

#[derive(Serialize, Debug)]
struct Donation {
    fund: ActionHash,
    amount: u64,
    donor: Donor,
    reference: String,
    refund_of: Option<ActionHash>,
}

#[derive(Serialize, Debug)]
struct Receipt {
    fund: ActionHash,
    amount: u64,
    note: String,
    files: Vec<EntryHash>,
}

#[derive(Serialize, Debug)]
enum Source {
    Donated,
    Bought {
        fund: ActionHash,
        receipt: ActionHash,
    },
}

#[derive(Serialize, Debug)]
struct Asset {
    manager: ActionHash,
    membership: ActionHash,
    holder: ActionHash,
    name: String,
    category: String,
    counting: String,
    count: u32,
    unit: Option<String>,
    description: String,
    place: Option<()>,
    photos: Vec<EntryHash>,
    source: Source,
}

#[derive(Serialize, Debug)]
enum Motion {
    Fund {
        fund: ActionHash,
        source: Option<ActionHash>,
    },
    Receipt {
        receipt: ActionHash,
    },
    Accept {
        asset: ActionHash,
    },
}

#[derive(Serialize, Debug)]
enum ProposalKind {
    Asset(Motion),
}

#[derive(Serialize, Debug)]
struct VoteInput {
    proposal: ActionHash,
    choice: String,
}

#[derive(Deserialize, Debug)]
struct FundView {
    raised: u64,
    donors: u32,
    stage: String,
    band: String,
}

#[derive(Deserialize, Debug)]
struct AssetView {
    id: ActionHash,
    status: String,
}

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

#[tokio::test(flavor = "multi_thread")]
async fn a_holding_body_applies_is_marked_and_changes_purchasers() {
    let net = Net::new(3, 3, "holding").await;
    let agent = |i: usize| net.cells[i].0.agent_pubkey().clone();
    let mut wrong = body();
    wrong.agreement = 2;
    let refused: Result<ActionHash, _> = holding(&net, 0, "apply_holding", wrong).await;
    assert!(refused.is_err(), "the current agreement must be signed");
    let id: ActionHash = holding(&net, 0, "apply_holding", body()).await.unwrap();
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
        let _: ActionHash = holding(&net, i, "mark_holding", input).await.unwrap();
    }
    net.settle().await;
    let view: Option<BodyView> = holding(&net, 1, "get_holding", id.clone()).await.unwrap();
    let view = view.expect("the body is listed");
    assert_eq!(
        (view.support, view.oppose),
        (3, 0),
        "a newer mark replaces the older"
    );
    assert_eq!(view.standing, "pending", "the network votes for a week");

    let change = |c: &str, to: usize| PurchaserInput {
        body: id.clone(),
        change: c.into(),
        agent: agent(to),
    };
    let r: Result<ActionHash, _> = holding(&net, 1, "change_purchasers", change("add", 2)).await;
    assert!(r.is_err(), "only a purchaser adds purchasers");
    let _: ActionHash = holding(&net, 0, "change_purchasers", change("add", 1))
        .await
        .unwrap();
    let _: ActionHash = holding(&net, 1, "change_purchasers", change("add", 2))
        .await
        .unwrap();
    let r: Result<ActionHash, _> = holding(&net, 1, "change_purchasers", change("remove", 2)).await;
    assert!(r.is_err(), "only the founder removes");
    let _: ActionHash = holding(&net, 0, "change_purchasers", change("hand_over", 1))
        .await
        .unwrap();
    let _: ActionHash = holding(&net, 1, "change_purchasers", change("remove", 0))
        .await
        .unwrap();
    net.settle().await;
    let view: Option<BodyView> = holding(&net, 2, "get_holding", id).await.unwrap();
    let view = view.unwrap();
    assert_eq!(view.founder, agent(1), "the founder role was handed over");
    assert_eq!(view.purchasers, vec![agent(1), agent(2)]);
    net.shut_down().await;
}

#[tokio::test(flavor = "multi_thread")]
async fn a_fund_is_approved_paid_bought_and_becomes_an_asset() {
    let net = Net::new(2, 2, "fund").await;
    let space = net.space.clone().unwrap();
    let holder = ActionHash::from_raw_36(vec![7; 36]);
    let m0: Option<ActionHash> = net.call(0, "project", "my_membership", ()).await;
    let m0 = m0.unwrap();
    let fund = |deadline: i64| Fund {
        space: space.clone(),
        membership: m0.clone(),
        manager: space.clone(),
        holder: holder.clone(),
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
    assert_eq!(stage(&net).await, ("proposed".into(), "low".into(), 0));

    pass(
        &net,
        Motion::Fund {
            fund: id.clone(),
            source: None,
        },
    )
    .await;
    assert_eq!(stage(&net).await.0, "raising");
    let pay = |amount, donor, reference: &str| Donation {
        fund: id.clone(),
        amount,
        donor,
        reference: reference.into(),
        refund_of: None,
    };
    let me = net.cells[1].1.agent_pubkey().clone();
    let _: ActionHash = net
        .call(
            1,
            "assets",
            "record_payment",
            pay(30_000, Donor::Named(me.clone()), "pi_1"),
        )
        .await;
    let again: Result<ActionHash, _> = net
        .try_call(
            1,
            "assets",
            "record_payment",
            pay(30_000, Donor::Named(me), "pi_1"),
        )
        .await;
    assert!(again.is_err(), "one payment is recorded once");
    net.settle().await;
    assert_eq!(stage(&net).await, ("raising".into(), "high".into(), 30_000));
    let _: ActionHash = net
        .call(
            0,
            "assets",
            "record_payment",
            pay(10_000, Donor::Private(vec![1, 2, 3]), "pi_2"),
        )
        .await;
    net.settle().await;
    assert_eq!(stage(&net).await, ("buying".into(), "full".into(), 40_000));

    let receipt = Receipt {
        fund: id.clone(),
        amount: 40_000,
        note: "Nursery invoice".into(),
        files: vec![EntryHash::from_raw_36(vec![3; 36])],
    };
    let receipt: ActionHash = net.call(0, "assets", "post_receipt", receipt).await;
    net.settle().await;
    assert_eq!(stage(&net).await.0, "check_receipt");
    pass(
        &net,
        Motion::Receipt {
            receipt: receipt.clone(),
        },
    )
    .await;
    assert_eq!(stage(&net).await.0, "done");

    let asset = |source| Asset {
        manager: space.clone(),
        membership: m0.clone(),
        holder: holder.clone(),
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
    let _: ActionHash = net
        .call(
            0,
            "assets",
            "record_asset",
            asset(Source::Bought { fund: id, receipt }),
        )
        .await;
    let given: ActionHash = net
        .call(0, "assets", "record_asset", asset(Source::Donated))
        .await;
    net.settle().await;
    let held = statuses(&net).await;
    assert_eq!(
        held.iter().filter(|a| a.status == "held").count(),
        1,
        "the bought one counts at once"
    );
    assert!(
        held.iter().any(|a| a.id == given && a.status == "awaiting"),
        "a donation waits for a vote"
    );
    pass(
        &net,
        Motion::Accept {
            asset: given.clone(),
        },
    )
    .await;
    assert!(statuses(&net).await.iter().all(|a| a.status == "held"));
    net.shut_down().await;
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

async fn stage(net: &Net) -> (String, String, u64) {
    let funds: Vec<FundView> = net.call(1, "assets", "funds", ()).await;
    let f = &funds[0];
    assert!(f.donors <= 2);
    (f.stage.clone(), f.band.clone(), f.raised)
}

async fn statuses(net: &Net) -> Vec<AssetView> {
    net.call(1, "assets", "inventory", ()).await
}
