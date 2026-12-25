//! How long common pages take to read (ADR 0194), to compare two builds of the conductor.
//! Ignored in CI; run it on purpose, once with each build, on the same machine:
//! `cargo test -p scenarios --test read_speed -- --ignored --nocapture`

use std::time::{Duration, Instant};

use holochain::prelude::*;
use holochain::sweettest::{await_consistency, SweetCell, SweetConductorBatch};
use serde::{de::IgnoredAny, Serialize};

mod common;

use common::chats::chat_network;
use common::net::Net;

const MESSAGES: usize = 150;
/// Every third message is taken back: a deleted link is the one read that now looks further.
const DELETED: usize = 3;
const ROUNDS: usize = 40;

#[derive(Serialize, Debug)]
struct Post {
    body: String,
    reply_to: Option<ActionHash>,
}

fn post(n: usize) -> Post {
    Post {
        body: format!("Message {n}"),
        reply_to: None,
    }
}

#[derive(Serialize, Debug, Clone, Copy)]
struct Older {
    limit: Option<u32>,
}

#[derive(Serialize, Debug)]
struct StartInput {
    members: Vec<AgentPubKey>,
    title: Option<String>,
}

fn print(what: &str, mut took: Vec<Duration>) {
    took.sort();
    let ms = |d: Duration| d.as_secs_f64() * 1e3;
    println!(
        "SPEED | {what} | median {:.1} ms | fastest {:.1} ms | slowest {:.1} ms",
        ms(took[ROUNDS / 2]),
        ms(took[0]),
        ms(took[ROUNDS - 1])
    );
}

async fn time<I: Serialize + std::fmt::Debug + Clone>(net: &Net, zome: &str, func: &str, input: I) {
    let mut took = Vec::new();
    for _ in 0..ROUNDS {
        let start = Instant::now();
        let _: IgnoredAny = net.call(0, zome, func, input.clone()).await;
        took.push(start.elapsed());
    }
    print(&format!("{zome}/{func}"), took);
}

#[tokio::test(flavor = "multi_thread")]
#[ignore = "a measurement, not a check"]
async fn how_long_a_project_takes_to_read() {
    let net = Net::new(2, 2, "read-speed").await;
    for n in 0..MESSAGES {
        let id: ActionHash = net.call(1, "discussion", "post_message", post(n)).await;
        if n % DELETED == 0 {
            let _: () = net.call(1, "discussion", "delete_message", id).await;
        }
    }
    net.settle().await;
    let limit = Some(200);
    for _ in 0..2 {
        time(&net, "discussion", "older_messages", Older { limit }).await;
        time(&net, "project", "get_project", ()).await;
        time(&net, "project", "member_snapshot", ()).await;
    }
    let directory = net.cells[0].0.zome("identity");
    let people: Vec<AgentPubKey> = net
        .cells
        .iter()
        .map(|(d, _)| d.agent_pubkey().clone())
        .collect();
    let mut took = Vec::new();
    for _ in 0..ROUNDS {
        let start = Instant::now();
        let _: IgnoredAny = net.conductors[0]
            .call(&directory, "get_people", people.clone())
            .await;
        took.push(start.elapsed());
    }
    print("identity/get_people", took);
    net.shut_down().await;
}

#[tokio::test(flavor = "multi_thread")]
#[ignore = "a measurement, not a check"]
async fn how_long_a_chat_takes_to_read() {
    let mut conductors = SweetConductorBatch::standard(2).await;
    let (cells, _) = chat_network(&mut conductors, "group").await;
    let chats: Vec<SweetCell> = cells.iter().map(|(_, c)| c.clone()).collect();
    let zome = |i: usize| chats[i].zome("messages");
    let start = StartInput {
        members: vec![chats[1].agent_pubkey().clone()],
        title: Some("Crew".into()),
    };
    let () = conductors[0].call(&zome(0), "start_chat", start).await;
    await_consistency(&chats).await.expect("consistency");
    for n in 0..MESSAGES {
        let id: ActionHash = conductors[1].call(&zome(1), "post_message", post(n)).await;
        if n % DELETED == 0 {
            let () = conductors[1].call(&zome(1), "delete_message", id).await;
        }
    }
    await_consistency(&chats).await.expect("consistency");
    for func in ["list_messages", "summary", "list_messages", "summary"] {
        let mut took = Vec::new();
        for _ in 0..ROUNDS {
            let start = Instant::now();
            let _: IgnoredAny = conductors[0].call(&zome(0), func, ()).await;
            took.push(start.elapsed());
        }
        print(&format!("messages/{func}"), took);
    }
    common::shut_down(conductors).await;
}
