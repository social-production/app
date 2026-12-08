//! Requests for assets between two spaces (ADR 0136): the requester proposes in its own space
//! and mirrors it into the manager, each side votes on its half, the first request to pass for
//! overlapping dates wins, and both sides sign and vote on the hand-over.

use holochain::prelude::*;

mod common;

use common::assets::*;
use common::links::Pair;

const DAY_US: i64 = 24 * 60 * 60 * 1_000_000;

/// Space 0 (agent 0) borrows from space 1 (agent 1), which manages the asset.
const ASKS: usize = 0;
const HOLDS: usize = 1;

#[tokio::test(flavor = "multi_thread")]
async fn a_request_passes_on_both_sides_wins_and_is_handed_over() {
    let pair = Pair::new().await;
    let m = [member(&pair, ASKS).await, member(&pair, HOLDS).await];
    let asset = ladder(&pair, &m[HOLDS]).await;
    let first = compete(&pair, &asset).await;
    hand_over(&pair, &m, &first).await;
    pair.shut_down().await;
}

/// The manager records a donated ladder; the asking side can't record it there.
async fn ladder(pair: &Pair, membership: &ActionHash) -> ActionHash {
    let asset = Asset {
        manager: pair.spaces[HOLDS].clone(),
        membership: membership.clone(),
        holder: ActionHash::from_raw_36(vec![7; 36]),
        name: "Ladder".into(),
        category: "tools".into(),
        counting: "each".into(),
        count: 1,
        unit: None,
        description: String::new(),
        place: None,
        photos: Vec::new(),
        source: Source::Donated,
    };
    let refused = try_call(pair, ASKS, HOLDS, "assets", "record_asset", &asset).await;
    assert!(
        refused.is_err(),
        "only the manager's members record its assets"
    );
    let asset: ActionHash = pair
        .call(HOLDS, HOLDS, "assets", "record_asset", asset)
        .await;
    pair.settle().await;
    asset
}

/// Two overlapping lends; the manager passes both, the first passed wins. Returns its halves.
async fn compete(pair: &Pair, asset: &ActionHash) -> (ActionHash, ActionHash) {
    let now = Timestamp::now().as_micros();
    let lend = AssetRequest {
        asset: asset.clone(),
        away: None,
        count: 1,
        use_up: false,
        from: Timestamp::from_micros(now + DAY_US),
        until: Some(Timestamp::from_micros(now + 5 * DAY_US)),
        for_user: false,
        for_space: None,
        note: "For the build day".into(),
        source: None,
    };
    let first = request(pair, lend.clone()).await;
    let second = request(pair, lend).await;
    for half in [&first, &second] {
        pair.vote(HOLDS, HOLDS, &half.1, "Yes").await;
    }
    let held: Vec<RequestView> = pair.call(HOLDS, HOLDS, "assets", "requests", ()).await;
    let won: Vec<&ActionHash> = held.iter().filter(|r| r.won).map(|r| &r.id).collect();
    assert_eq!(won, vec![&first.1], "the first to pass wins");
    assert!(held.iter().all(|r| r.status == "passed"));
    first
}

/// Each side signs against its own half; the manager votes the hand-over happened.
async fn hand_over(pair: &Pair, m: &[ActionHash; 2], first: &(ActionHash, ActionHash)) {
    let sign = |side, membership: &ActionHash, request: &ActionHash| HandOver {
        request: request.clone(),
        side,
        membership: Some(membership.clone()),
        note: String::new(),
        photos: Vec::new(),
    };
    let sent = sign(Side::Sent, &m[HOLDS], &first.1);
    let sent: ActionHash = pair
        .call(HOLDS, HOLDS, "assets", "sign_hand_over", sent)
        .await;
    let got = sign(Side::Received, &m[ASKS], &first.0);
    let _: ActionHash = pair.call(ASKS, ASKS, "assets", "sign_hand_over", got).await;
    pair.settle().await;
    let vote = ProposalKind::Asset(Motion::HandOver { hand_over: sent });
    let _: ActionHash = pair.call(HOLDS, HOLDS, "governance", "propose", vote).await;
    pair.settle().await;
    let held: Vec<RequestView> = pair.call(HOLDS, HOLDS, "assets", "requests", ()).await;
    let r = held
        .iter()
        .find(|r| r.id == first.1)
        .expect("the winning request");
    assert!(
        r.sent.is_some() && r.received.is_some(),
        "both sides signed"
    );
    assert!(r.handed_over, "the manager's members confirmed it");
    assert_eq!(r.steps.len(), 2, "the manager sees both signatures");
    // The borrowing side reads the whole story on its own half too.
    let asked: Vec<RequestView> = pair.call(ASKS, ASKS, "assets", "requests", ()).await;
    let mine = asked
        .iter()
        .find(|r| r.id == first.0)
        .expect("the requesting half");
    assert!(
        mine.sent.is_some() && mine.received.is_some(),
        "the borrower sees the manager's sent"
    );
    assert_eq!(
        mine.asset_name, "Ladder",
        "the borrower sees the asset's name"
    );
}

async fn member(pair: &Pair, p: usize) -> ActionHash {
    let m: Option<ActionHash> = pair.call(p, p, "project", "my_membership", ()).await;
    m.expect("a founder is a member of their space")
}

/// Agent 0 files the request in its space (with its own Yes) and mirrors it into the manager.
/// Returns (the requester's half, the manager's half).
async fn request(pair: &Pair, r: AssetRequest) -> (ActionHash, ActionHash) {
    let mine: ActionHash = pair
        .call(
            ASKS,
            ASKS,
            "governance",
            "propose",
            ProposalKind::Asset(Motion::Request(r.clone())),
        )
        .await;
    let mirror = AssetRequest {
        source: Some(mine.clone()),
        ..r
    };
    let theirs: ActionHash = pair
        .call(
            ASKS,
            HOLDS,
            "governance",
            "propose",
            ProposalKind::Asset(Motion::Request(mirror)),
        )
        .await;
    pair.settle().await;
    (mine, theirs)
}

async fn try_call<I: serde::Serialize + std::fmt::Debug>(
    pair: &Pair,
    agent: usize,
    project: usize,
    zome: &str,
    func: &str,
    payload: I,
) -> Result<ActionHash, String> {
    let zome = pair.cells[agent].zome(zome);
    let input = common::net::Scoped {
        space: pair.spaces[project].clone(),
        input: payload,
    };
    Box::pin(pair.conductors[agent].call_fallible(&zome, func, input))
        .await
        .map_err(|e| format!("{e:?}"))
}
