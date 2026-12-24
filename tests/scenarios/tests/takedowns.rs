//! One moderator removing child abuse material (ADR 0184). All content here is placeholder text.
//! A founder alone removes a reported message for every reader; a volunteer nobody voted for,
//! a removal without its report and a forged pointer do nothing; more than half of the
//! moderators put it back; and a moderator voted out keeps their earlier removals, not the power.

use holochain::prelude::*;
use holochain::sweettest::SweetConductorBatch;
use identity_integrity::Seat;

mod common;

use common::net::Net;
use common::takedowns::{removal, ModerationView, PointerInput, ReportInput, ReportVoteInput};

#[tokio::test(flavor = "multi_thread")]
async fn one_moderator_removes_and_more_than_half_put_back() {
    // 0 and 1 are founders, so moderators; 2 reports; 3 wrote the item; 4 only volunteers.
    let net = Net::new(5, 2, "takedowns").await;
    let item = net.post(3, "test item", None).await;
    net.settle().await;
    let answer = net.post(2, "an answer", Some(item.clone())).await;
    let _: ActionHash = net.directory(4, "volunteer_board", true).await.expect("ok");
    net.settle().await;

    let report = moderators_are_told(&net, &item).await;
    a_volunteer_is_refused(&net, &item, &report).await;
    nothing_goes_without_its_report(&net).await;

    let after = net.remove(1, &report).await.expect("one founder is enough");
    assert_eq!(after.state, "removed");
    net.settle().await;
    for i in 0..5 {
        assert_eq!(net.state(i, &item).await, "removed", "agent {i}");
        let left = net.message(i, &item).await.expect("its place is kept");
        assert!(left.removed && left.body.is_empty(), "agent {i}: {left:?}");
        assert_eq!(left.author, net.agent(3));
        let quote = net.message(i, &answer).await.expect("the answer stays");
        let quote = quote.reply_to.expect("it answers something");
        assert!(
            quote.deleted && quote.preview.is_empty(),
            "agent {i}: {quote:?}"
        );
    }
    let listed = net.takedowns(4).await;
    assert_eq!(listed.len(), 1, "anyone reads the list: {listed:?}");
    assert_eq!(
        (listed[0].by.clone(), listed[0].kind.as_str()),
        (net.agent(1), "message")
    );
    assert!(!listed[0].may_vote, "only moderators put it back");

    the_seed_finds_what_to_erase(&net, &item, &answer).await;
    put_back_needs_more_than_half(&net, &item, &listed[0].id).await;
    a_former_moderator(&net, &item).await;
    net.shut_down().await;
}

/// An open spam report doesn't stand in the way, both founders get a sealed copy that opens for
/// nobody else, and members' votes don't end the report.
async fn moderators_are_told(net: &Net, item: &ActionHash) -> ActionHash {
    let spam = net.report(4, item, "spam").await;
    assert!(spam.told.is_empty(), "nobody is woken for spam");
    let sent = net.report(2, item, "child-abuse").await;
    let mut told = sent.told.clone();
    told.sort();
    let mut founders = vec![net.agent(0), net.agent(1)];
    founders.sort();
    assert_eq!(told, founders);
    assert_eq!(
        sent.report.as_ref().map(|r| r.reason.as_str()),
        Some("child-abuse")
    );
    net.settle().await;
    for (i, count) in [(0, 1), (1, 1), (2, 0), (3, 0), (4, 0)] {
        let got: Vec<serde::de::IgnoredAny> = net
            .directory(i, "urgent_reports", ())
            .await
            .expect("a list");
        assert_eq!(got.len(), count, "agent {i}");
    }
    let report = sent.report_id();
    let no = ReportVoteInput {
        report: report.clone(),
        yes: false,
    };
    let voted: ModerationView = net.call(4, "discussion", "vote_report", no).await;
    assert_eq!(voted.state, "under_review");
    net.settle().await;
    report
}

/// A volunteer nobody voted for: refused by the app, and by every validator without it.
async fn a_volunteer_is_refused(net: &Net, item: &ActionHash, report: &ActionHash) {
    let refused = net.remove(4, report).await.expect_err("no votes, no power");
    assert!(refused.contains("people have voted for"), "{refused}");
    let space = net.space.clone().expect("a public space");
    for seat in [Seat::Founder, Seat::Voted(vec![])] {
        let raw: Result<ActionHash, String> = net
            .directory(4, "submit_takedown", removal(&space, item, report, seat))
            .await;
        assert!(raw.is_err(), "validators refuse it too");
    }
    assert_eq!(net.state(0, item).await, "under_review");
}

/// A founder's removal of something nobody reported as child abuse isn't valid here, isn't on
/// the list, and a pointer to a removal that doesn't exist is ignored.
async fn nothing_goes_without_its_report(net: &Net) {
    let space = net.space.clone().expect("a public space");
    let fine = net.post(2, "a normal message", None).await;
    net.settle().await;
    let spam = net.report(4, &fine, "spam").await.report_id();
    net.settle().await;
    let refused = net
        .remove(0, &spam)
        .await
        .expect_err("only this one reason");
    assert!(refused.contains("Members' votes decide"), "{refused}");
    let takedown: ActionHash = net
        .directory(
            0,
            "submit_takedown",
            removal(&space, &fine, &spam, Seat::Founder),
        )
        .await
        .expect("the directory can't see the report");
    let point = |report: &ActionHash, takedown: &ActionHash| PointerInput {
        item: fine.clone(),
        report: report.clone(),
        takedown: takedown.clone(),
    };
    let forged: Result<(), String> = net
        .try_call(
            0,
            "discussion",
            "submit_takedown_pointer",
            point(&spam, &takedown),
        )
        .await;
    assert!(forged.is_err(), "validators check the report's reason");
    // With a real report, a pointer needs a removal that exists and names it.
    let real = net.report(3, &fine, "child-abuse").await.report_id();
    net.settle().await;
    let () = net
        .call(
            4,
            "discussion",
            "submit_takedown_pointer",
            point(&real, &takedown),
        )
        .await;
    net.settle().await;
    for i in 0..5 {
        assert_eq!(net.state(i, &fine).await, "under_review", "agent {i}");
        let shown = net.message(i, &fine).await.expect("still there");
        assert_eq!(shown.body, "a normal message", "agent {i}");
        assert!(net.takedowns(i).await.is_empty(), "agent {i}");
    }
}

/// The seed asks which records hold a removed item's content, and gets them for nothing else.
async fn the_seed_finds_what_to_erase(net: &Net, item: &ActionHash, answer: &ActionHash) {
    #[derive(serde::Deserialize, Debug)]
    struct Behind {
        entries: Vec<EntryHash>,
        author: AgentPubKey,
    }
    let behind: Behind = net
        .call(4, "discussion", "behind_removed", item.clone())
        .await;
    assert_eq!((behind.entries.len(), behind.author), (1, net.agent(3)));
    let other: Result<Behind, String> = net
        .try_call(4, "discussion", "behind_removed", answer.clone())
        .await;
    assert!(other.is_err(), "nothing that wasn't removed: {other:?}");
}

async fn put_back_needs_more_than_half(net: &Net, item: &ActionHash, takedown: &ActionHash) {
    assert!(
        net.put_back(2, takedown).await.is_err(),
        "members don't decide this"
    );
    net.put_back(0, takedown).await.expect("a founder votes");
    net.settle().await;
    assert_eq!(
        net.state(3, item).await,
        "removed",
        "one of two isn't more than half"
    );
    net.put_back(1, takedown)
        .await
        .expect("the other one agrees");
    net.settle().await;
    for i in 0..5 {
        assert_ne!(net.state(i, item).await, "removed", "agent {i}");
        let back = net.message(i, item).await.expect("it is back");
        assert_eq!((back.removed, back.body.as_str()), (false, "test item"));
    }
    let listed = net.takedowns(2).await;
    let back = listed[0].put_back.as_ref().expect("listed as put back");
    assert_eq!((back.yes, back.of), (2, 2));
}

/// Agent 1's removal was undone, so the item takes a new report and someone else. Then 0 is
/// voted out: what they removed stays removed, and what they try after does nothing.
async fn a_former_moderator(net: &Net, item: &ActionHash) {
    let report = net.report(2, item, "child-abuse").await.report_id();
    net.settle().await;
    let again = net.remove(1, &report).await.expect_err("theirs was undone");
    assert!(again.contains("another moderator decides"), "{again}");
    let done = net.remove(0, &report).await.expect("another moderator can");
    assert_eq!(done.state, "removed");
    let later = net.post(2, "another test item", None).await;
    net.settle().await;

    net.board_vote(3, 0, "no").await;
    net.settle().await;
    assert_eq!(
        net.state(4, item).await,
        "removed",
        "made while they moderated"
    );
    let report = net.report(3, &later, "child-abuse").await;
    assert_eq!(report.told, [net.agent(1)], "0 no longer moderates");
    net.settle().await;
    let report = report.report_id();
    assert!(net.remove(0, &report).await.is_err());
    // Their proof of having been a founder is still true, so validators pass it; readers don't.
    let space = net.space.clone().expect("a public space");
    let takedown: ActionHash = net
        .directory(
            0,
            "submit_takedown",
            removal(&space, &later, &report, Seat::Founder),
        )
        .await
        .expect("written");
    let pointer = PointerInput {
        item: later.clone(),
        report,
        takedown,
    };
    let () = net
        .call(0, "discussion", "submit_takedown_pointer", pointer)
        .await;
    net.settle().await;
    for i in 1..5 {
        assert_eq!(net.state(i, &later).await, "under_review", "agent {i}");
    }
}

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

/// Moderators can't see a private space, so nobody outside hears of a report in one. It hides
/// the item at once, and the people in the space decide.
#[tokio::test(flavor = "multi_thread")]
async fn a_private_space_keeps_its_reports_inside() {
    let net = Net::new(3, 1, "private.takedowns").await;
    let item = net.post(1, "test item", None).await;
    net.settle().await;
    let sent = net.report(2, &item, "child-abuse").await;
    assert_eq!((sent.state.as_str(), sent.told.len()), ("hidden", 0));
    net.settle().await;
    let refused = net.remove(0, &sent.report_id()).await.expect_err("private");
    assert!(refused.contains("private spaces"), "{refused}");
    // The space's own report works the same way.
    let whole = ReportInput {
        reason: "child-abuse".into(),
        description: "test report".into(),
    };
    let whole: ModerationView = net.call(1, "discussion", "report_space", whole).await;
    assert_eq!((whole.state.as_str(), whole.told.len()), ("hidden", 0));
    net.shut_down().await;
}
