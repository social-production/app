//! Who can't remove anything alone (ADR 0184): a volunteer seated while nobody votes, and any
//! moderator in a private space. All content here is placeholder text.

use holochain::prelude::*;
use holochain::sweettest::SweetConductorBatch;
use identity_integrity::Seat;

mod common;

use common::net::Net;
use common::takedowns::{removal, ModerationView, ReportInput};

/// While nobody votes, the quorum is 0 and a volunteer is seated at once. That seat can't
/// remove anything: not by the app's rules, and not by the validators'.
#[tokio::test(flavor = "multi_thread")]
async fn a_seat_without_votes_has_no_power() {
    #[derive(serde::Deserialize, Debug)]
    struct Row {
        standing: String,
        may_remove: bool,
    }
    #[derive(serde::Deserialize, Debug)]
    struct Board {
        rows: Vec<Row>,
    }
    let mut conductors = SweetConductorBatch::standard(1).await;
    let cells = common::directory_network(&mut conductors, 0).await;
    let zome = cells[0].zome("identity");
    let _: ActionHash = conductors[0].call(&zome, "volunteer_board", true).await;
    let board: Board = conductors[0].call(&zome, "get_board", ()).await;
    assert_eq!(board.rows[0].standing, "moderator", "seated straight away");
    assert!(!board.rows[0].may_remove);
    let any = ActionHash::from_raw_36(vec![7; 36]);
    let raw: Result<ActionHash, _> = conductors[0]
        .call_fallible(
            &zome,
            "submit_takedown",
            removal(&any, &any, &any, Seat::Voted(vec![])),
        )
        .await;
    assert!(raw.is_err());
    common::shut_down(conductors).await;
}

/// Moderators can't see a private space, so nobody outside hears of a report in one. Two reports
/// hide the item in a space with two others, and the people in the space decide.
#[tokio::test(flavor = "multi_thread")]
async fn a_private_space_keeps_its_reports_inside() {
    let net = Net::new(3, 1, "private.takedowns").await;
    let item = net.post(1, "test item", None).await;
    net.settle().await;
    let sent = net.report(2, &item, "child-abuse").await;
    assert_eq!((sent.state.as_str(), sent.told.len()), ("under_review", 0));
    net.settle().await;
    net.vote_report(0, &sent.report_id(), true).await;
    net.settle().await;
    assert_eq!(net.state(1, &item).await, "hidden");
    let refused = net.remove(0, &sent.report_id()).await.expect_err("private");
    assert!(refused.contains("private spaces"), "{refused}");
    // The space's own report works the same way.
    let whole = ReportInput {
        reason: "child-abuse".into(),
        description: "test report".into(),
    };
    let whole: ModerationView = net.call(1, "discussion", "report_space", whole).await;
    assert_eq!(
        (whole.state.as_str(), whole.told.len()),
        ("under_review", 0)
    );
    net.shut_down().await;
}
