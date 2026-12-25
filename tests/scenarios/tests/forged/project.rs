//! Memberships, assets and the chat of a project.

use std::time::{Duration, Instant};

use holochain::prelude::*;
use serde::{Deserialize, Serialize};

use crate::common::assets::AssetView;
use crate::common::forger::{judged, none_counts, Forger, Forgery};
use crate::common::net::Net;

/// `project_integrity` and `discussion_integrity` in `dna.yaml`, and their kinds.
const PROJECT: u8 = 1;
const DISCUSSION: u8 = 2;
const ASSET: u8 = 16;
const ASSETS: u8 = 20;
const CHAT_MESSAGES: u8 = 0;

#[derive(Serialize, Debug)]
enum Source {
    Moved { from: ActionHash },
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
struct Post {
    body: String,
    reply_to: Option<ActionHash>,
}

#[derive(Serialize, Debug, Default)]
struct Older {
    limit: Option<u32>,
}

#[derive(Deserialize, Debug)]
struct Message {
    id: ActionHash,
}

#[derive(Deserialize, Debug)]
struct Page {
    messages: Vec<Message>,
}

/// An asset that says it came from another, which makes it held without a vote. It didn't.
fn asset(space: &ActionHash, membership: ActionHash) -> Asset {
    Asset {
        manager: space.clone(),
        membership,
        holder: space.clone(),
        name: "Excavator".into(),
        category: "vehicle".into(),
        counting: "each".into(),
        count: 1,
        unit: None,
        description: String::new(),
        place: None,
        photos: Vec::new(),
        source: Source::Moved {
            from: space.clone(),
        },
    }
}

#[tokio::test(flavor = "multi_thread")]
async fn refused_project_records_count_for_nobody() {
    let net = Net::new(3, 3, "forged").await;
    let space = net.space.clone().expect("a space in the commons");
    let post = Post {
        body: "The beds are dug.".into(),
        reply_to: None,
    };
    let said: ActionHash = net.call(1, "discussion", "post_message", post).await;
    net.settle().await;

    let bens = net.cells[1].1.agent_pubkey().clone();
    let member: Option<ActionHash> = net.call(1, "project", "my_membership", ()).await;
    let member = member.expect("a member");
    let (who, cell) = (&net.conductors[2], &net.cells[2].1);
    let project = Forger::new(who, cell, "project", PROJECT).await;
    let discussion = Forger::new(who, cell, "project", DISCUSSION).await;
    let listed = discussion
        .made_by(space.clone(), CHAT_MESSAGES, &bens)
        .await;

    let made = project.entry(ASSET, asset(&space, member.clone())).await;
    project.link(space.clone(), made.clone(), ASSETS, &[]).await;
    let made = vec![
        ("an asset", made),
        ("a membership deleted", project.unlink(&member).await),
        ("a chat message deleted", discussion.unlink(&listed).await),
    ];
    let _: () = net.call(2, "project", "set_signal", Some("Demand")).await;
    let first = Forger::new(&net.conductors[0], &net.cells[0].1, "project", PROJECT).await;
    let second = Forger::new(&net.conductors[1], &net.cells[1].1, "project", PROJECT).await;
    judged(&[&first, &second], &made).await;

    let assets: Vec<AssetView> = net.call(0, "assets", "inventory", ()).await;
    let members: Vec<ActionHash> = net.call(0, "project", "member_snapshot", ()).await;
    let page: Page = net
        .call(0, "discussion", "older_messages", Older::default())
        .await;
    let counts = [
        assets.iter().any(|a| a.id == made[0].1),
        !members.contains(&member),
        !page.messages.iter().any(|m| m.id == said),
    ];
    let found: Vec<Forgery> = made
        .into_iter()
        .zip(counts)
        .map(|((what, hash), counts)| Forgery { what, hash, counts })
        .collect();
    none_counts("project", &found);
    net.shut_down().await;
}

/// Nobody can judge a record that rests on something nobody has. That is no refusal: it may be an
/// honest one, whose writer has what it rests on and is offline.
#[tokio::test(flavor = "multi_thread")]
async fn a_record_waiting_for_its_verdict_is_not_hidden() {
    let net = Net::new(2, 2, "waiting").await;
    let space = net.space.clone().expect("a space in the commons");
    let (who, cell) = (&net.conductors[1], &net.cells[1].1);
    let writer = Forger::new(who, cell, "project", PROJECT).await;
    let nothing = ActionHash::from_raw_32(vec![7; 32]);
    let open = writer.entry(ASSET, asset(&space, nothing)).await;
    let _: () = net.call(1, "project", "set_signal", Some("Demand")).await;

    let reader = Forger::new(&net.conductors[0], &net.cells[0].1, "project", PROJECT).await;
    let found = async || {
        let found = reader
            .host
            .get(open.clone().into(), GetOptions::local())
            .await;
        found.iter().flatten().count() == 1
    };
    let started = Instant::now();
    while !found().await {
        assert!(started.elapsed() < Duration::from_mins(1), "never found");
        tokio::time::sleep(Duration::from_millis(500)).await;
    }
    // Long enough for a verdict, if there were one.
    tokio::time::sleep(Duration::from_secs(20)).await;
    assert!(!reader.refused(&open).await && found().await);
    net.shut_down().await;
}
