//! Loans (ADR 0138): a member borrows for a private space as its named custodian, straight from
//! the managing project. An overdue loan flags the custodian and the space but never blocks a
//! new request; only the manager's members sign and vote a return; 30 days overdue, the manager
//! votes the loan written off, which clears the flag.

use holochain::prelude::*;

mod common;

use common::assets::*;
use common::links::Pair;

const DAY_US: i64 = 24 * 60 * 60 * 1_000_000;
const BORROWS: usize = 0;
const HOLDS: usize = 1;
const SEED: &str = "custodian.private.co-op";

#[tokio::test(flavor = "multi_thread")]
async fn an_overdue_loan_is_flagged_returned_by_the_manager_and_written_off() {
    let pair = Pair::new().await;
    let manager = member(&pair, HOLDS).await;
    let asset = saw(&pair, &manager).await;
    let now = Timestamp::now().as_micros();
    // Due back 35 days ago: overdue, and past the 30 days a write-off waits for.
    let late = borrow(&pair, &asset, now - 40 * DAY_US, now - 35 * DAY_US).await;
    let flags = flagged(&pair).await;
    assert_eq!(
        flags.len(),
        1,
        "the custodian and the space are flagged once"
    );
    assert_eq!(flags[0].state.as_deref(), Some("overdue"));
    assert!(flags[0].days_overdue >= 35);
    // Flagged, not blocked: the same custodian borrows again for the same space.
    let next = borrow(&pair, &asset, now - DAY_US, now + 3 * DAY_US).await;
    returned(&pair, &manager, &next).await;
    write_off(&pair, &late, &next).await;
    pair.shut_down().await;
}

async fn saw(pair: &Pair, membership: &ActionHash) -> ActionHash {
    let asset = Asset {
        manager: pair.spaces[HOLDS].clone(),
        membership: membership.clone(),
        holder: ActionHash::from_raw_36(vec![7; 36]),
        name: "Circular saw".into(),
        category: "tools".into(),
        counting: "each".into(),
        count: 2,
        unit: None,
        description: String::new(),
        place: None,
        photos: Vec::new(),
        source: Source::Donated,
    };
    let id: ActionHash = pair
        .call(HOLDS, HOLDS, "assets", "record_asset", asset)
        .await;
    pair.settle().await;
    id
}

/// Agent 0 borrows for the private co-op straight from the manager, which passes it.
async fn borrow(pair: &Pair, asset: &ActionHash, from: i64, until: i64) -> ActionHash {
    let r = AssetRequest {
        asset: asset.clone(),
        away: None,
        count: 1,
        use_up: false,
        from: Timestamp::from_micros(from),
        until: Some(Timestamp::from_micros(until)),
        for_user: true,
        for_space: Some(BorrowFor {
            seed: SEED.into(),
            name: "Brunswick housing co-op".into(),
        }),
        note: "For the fence".into(),
        source: None,
    };
    let kind = ProposalKind::Asset(Motion::Request(r));
    let id: ActionHash = pair
        .call(BORROWS, HOLDS, "governance", "propose", kind)
        .await;
    pair.settle().await;
    pair.vote(HOLDS, HOLDS, &id, "Yes").await;
    id
}

async fn flagged(pair: &Pair) -> Vec<LoanView> {
    #[derive(serde::Serialize, Debug)]
    struct FlagsInput {
        custodian: AgentPubKey,
        for_space: Option<String>,
    }
    let input = FlagsInput {
        custodian: pair.cells[BORROWS].agent_pubkey().clone(),
        for_space: Some(SEED.into()),
    };
    let zome = pair.cells[HOLDS].zome("assets");
    Box::pin(pair.conductors[HOLDS].call(&zome, "loan_flags", input)).await
}

async fn mine(pair: &Pair) -> Vec<LoanView> {
    let zome = pair.cells[BORROWS].zome("assets");
    Box::pin(pair.conductors[BORROWS].call(&zome, "my_loans", ())).await
}

fn state_of(loans: &[LoanView], id: &ActionHash) -> Option<String> {
    let loan = loans
        .iter()
        .find(|l| &l.request == id)
        .expect("the loan is listed");
    assert_eq!(loan.status, "passed");
    loan.state.clone()
}

/// The custodian can't sign the return; the manager's member does and its vote confirms it.
async fn returned(pair: &Pair, manager: &ActionHash, loan: &ActionHash) {
    let sign = |membership: Option<ActionHash>| HandOver {
        request: loan.clone(),
        side: Side::Returned,
        membership,
        note: "Back on the shelf".into(),
        photos: Vec::new(),
    };
    let zome = pair.cells[BORROWS].zome("assets");
    let input = common::net::Scoped {
        space: pair.spaces[HOLDS].clone(),
        input: sign(None),
    };
    let refused: Result<ActionHash, _> =
        Box::pin(pair.conductors[BORROWS].call_fallible(&zome, "sign_hand_over", input)).await;
    assert!(refused.is_err(), "only the manager's members sign a return");
    let back: ActionHash = pair
        .call(
            HOLDS,
            HOLDS,
            "assets",
            "sign_hand_over",
            sign(Some(manager.clone())),
        )
        .await;
    pair.settle().await;
    let vote = ProposalKind::Asset(Motion::HandOver { hand_over: back });
    let _: ActionHash = pair.call(HOLDS, HOLDS, "governance", "propose", vote).await;
    pair.settle().await;
    assert_eq!(
        state_of(&mine(pair).await, loan).as_deref(),
        Some("returned")
    );
}

/// A loan not yet 30 days overdue can't be written off; the late one can, clearing the flag.
async fn write_off(pair: &Pair, late: &ActionHash, recent: &ActionHash) {
    let motion = |request: &ActionHash| {
        ProposalKind::Asset(Motion::WriteOffLoan {
            request: request.clone(),
            reason: "Not back after five weeks".into(),
        })
    };
    let zome = pair.cells[HOLDS].zome("governance");
    let input = common::net::Scoped {
        space: pair.spaces[HOLDS].clone(),
        input: motion(recent),
    };
    let refused: Result<ActionHash, _> =
        Box::pin(pair.conductors[HOLDS].call_fallible(&zome, "propose", input)).await;
    assert!(
        refused.is_err(),
        "a write-off waits 30 days past the return date"
    );
    let _: ActionHash = pair
        .call(HOLDS, HOLDS, "governance", "propose", motion(late))
        .await;
    pair.settle().await;
    assert_eq!(
        state_of(&mine(pair).await, late).as_deref(),
        Some("written_off")
    );
    assert!(
        flagged(pair).await.is_empty(),
        "the write-off clears the flag"
    );
}

async fn member(pair: &Pair, p: usize) -> ActionHash {
    let m: Option<ActionHash> = pair.call(p, p, "project", "my_membership", ()).await;
    m.expect("a founder is a member of their space")
}
