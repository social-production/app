//! Enough child abuse reports hide a public item before a moderator acts, and it shows again when
//! the votes change or most moderators say it isn't (ADR 0184). All content is placeholder text.

use holochain::prelude::*;

mod common;

use common::net::Net;

#[tokio::test(flavor = "multi_thread")]
async fn enough_reports_hide_a_public_item_until_the_votes_change() {
    // 0 and 1 are founders, so moderators; 3 wrote the item.
    let net = Net::new(6, 2, "takedown_hiding").await;
    let item = net.post(3, "test item", None).await;
    net.settle().await;

    let sent = net.report(2, &item, "child-abuse").await;
    let mut told = sent.told.clone();
    told.sort();
    let mut moderators = vec![net.agent(0), net.agent(1)];
    moderators.sort();
    assert_eq!(told, moderators, "told at the first report, hidden or not");
    let report = sent.report_id();
    settled(&net, &item, "under_review").await;

    // The author can't answer, either way. A second person's yes hides it for everyone.
    for yes in [true, false] {
        let refused = net.try_vote_report(3, &report, yes).await;
        let why = refused.expect_err("the author's own answer");
        assert!(why.contains("your own"), "{why}");
    }
    settled(&net, &item, "under_review").await;
    net.vote_report(4, &report, true).await;
    settled(&net, &item, "hidden").await;
    assert!(net.takedowns(5).await.is_empty(), "hiding isn't removing");

    // Two of four is under 66%: it shows again. One of them changes their mind: hidden again.
    net.vote_report(5, &report, false).await;
    settled(&net, &item, "hidden").await;
    net.vote_report(1, &report, false).await;
    settled(&net, &item, "under_review").await;
    net.vote_report(5, &report, true).await;
    settled(&net, &item, "hidden").await;

    // Both moderators say it isn't child abuse: the report ends.
    net.vote_report(0, &report, false).await;
    settled(&net, &item, "visible").await;
    net.shut_down().await;
}

async fn settled(net: &Net, item: &ActionHash, state: &str) {
    net.settle().await;
    for i in 0..6 {
        assert_eq!(net.state(i, item).await, state, "agent {i}");
    }
}
