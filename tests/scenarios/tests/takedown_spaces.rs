//! A moderator removing a whole space (ADR 0184): it leaves the directory's lists, its listing
//! and its page keep only that it was removed, and its members' own reads still work. A
//! moderator seated by votes proves their seat with them.

use holochain::prelude::*;
use serde::{Deserialize, Serialize};

mod common;

use common::net::Net;
use common::takedowns::{ModerationView, ReportInput};

#[derive(Serialize, Debug)]
struct ListingInput {
    network_seed: String,
    title: String,
    summary: String,
    mode: String,
    subtype: String,
    location_label: String,
    phase: String,
    tags: Vec<String>,
}

#[derive(Deserialize, Debug)]
struct ListingView {
    id: ActionHash,
    creator: AgentPubKey,
    listing: Listing,
}

#[derive(Deserialize, Debug)]
struct Listing {
    network_seed: String,
    title: String,
    summary: String,
    phase: String,
}

#[derive(Deserialize, Debug)]
struct ProjectView {
    creator: AgentPubKey,
    charter: Option<common::net::Charter>,
    removed: bool,
}

#[tokio::test(flavor = "multi_thread")]
async fn a_moderator_seated_by_votes_removes_a_space() {
    // Nobody is a founder: 1 is seated by the votes of the others.
    let net = Net::new(4, 0, "takedown_spaces").await;
    let space = net.space.clone().expect("a public space");
    let seed = format!(
        "{}.space.{}",
        holo_hash::AgentPubKeyB64::from(net.agent(0)),
        holo_hash::ActionHashB64::from(space.clone())
    );
    let listing = ListingInput {
        network_seed: seed.clone(),
        title: "Test item".into(),
        summary: "A placeholder.".into(),
        mode: "productive".into(),
        subtype: "standard".into(),
        location_label: String::new(),
        phase: "Proposal".into(),
        tags: vec![],
    };
    let id: ActionHash = net
        .directory(0, "create_listing", listing)
        .await
        .expect("listed");
    let _: ActionHash = net.directory(1, "volunteer_board", true).await.expect("ok");
    net.settle().await;
    for i in [0, 2, 3] {
        net.board_vote(i, 1, "yes").await;
    }
    net.settle().await;

    let input = ReportInput {
        reason: "child-abuse".into(),
        description: "test report".into(),
    };
    let sent: ModerationView = net.call(2, "discussion", "report_space", input).await;
    assert_eq!(sent.told, [net.agent(1)]);
    net.settle().await;
    let done = net
        .remove(1, &sent.report_id())
        .await
        .expect("seated by votes");
    assert_eq!(done.state, "removed");
    assert_eq!(done.removal.map(|r| r.by), Some(net.agent(1)));
    net.settle().await;

    for i in 0..4 {
        everyone_sees_the_note(&net, i, &id, &seed).await;
    }
    // Alone on the board, the remover undoes their own mistake.
    let listed = net.takedowns(3).await;
    assert_eq!((listed[0].kind.as_str(), listed[0].of), ("project", 1));
    net.put_back(1, &listed[0].id).await.expect("their own");
    net.settle().await;
    let back: Option<ProjectView> = net.call(3, "project", "get_project", ()).await;
    let back = back.expect("it is back");
    assert!(!back.removed);
    assert_eq!(back.charter.map(|c| c.title), Some("Garden".into()));
    let all: Vec<ListingView> = net.directory(3, "list_projects", ()).await.expect("list");
    assert!(all
        .iter()
        .any(|l| l.id == id && l.listing.title == "Test item"));
    net.shut_down().await;
}

async fn everyone_sees_the_note(net: &Net, i: usize, id: &ActionHash, seed: &str) {
    let view: Option<ProjectView> = net.call(i, "project", "get_project", ()).await;
    let view = view.expect("what is left of it");
    assert!(view.removed && view.charter.is_none(), "agent {i}");
    assert_eq!(view.creator, net.agent(0));
    let chat: Vec<serde::de::IgnoredAny> = net.call(i, "discussion", "list_messages", ()).await;
    assert!(chat.is_empty());
    let all: Vec<ListingView> = net.directory(i, "list_projects", ()).await.expect("list");
    assert!(all.iter().all(|l| l.id != *id), "agent {i}");
    let own: Option<ListingView> = net
        .directory(i, "get_listing", id.clone())
        .await
        .expect("ok");
    let own = own.expect("a link to it still finds the note");
    assert_eq!(own.creator, net.agent(0));
    assert_eq!(own.listing.network_seed, seed);
    assert_eq!(own.listing.phase, "Removed");
    assert!(own.listing.title.is_empty() && own.listing.summary.is_empty());
    let mine: Vec<serde::de::IgnoredAny> = {
        let zome = net.cells[i].1.zome("project");
        net.conductors[i].call(&zome, "my_spaces", ()).await
    };
    assert!(mine.is_empty(), "agent {i} belongs only to the removed one");
}
