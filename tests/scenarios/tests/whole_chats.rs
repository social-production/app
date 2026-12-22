//! A chat reads back to its very first message (ADR 0171). `list_messages` gives the newest
//! 200; `older_messages` the ones before, page by page, for private chats and project chats:
//! every message once, in order, whoever wrote it, with nothing lost at a page's edge.

use holochain::prelude::*;
use holochain::sweettest::{await_consistency, SweetCell, SweetConductorBatch};
use serde::{Deserialize, Serialize};

mod common;

use common::chats::chat_network;
use common::net::{charter, Net};

/// More than one page of the newest messages.
const MANY: usize = 206;

#[derive(Serialize, Debug)]
struct StartInput {
    members: Vec<AgentPubKey>,
    title: Option<String>,
}

#[derive(Serialize, Debug)]
struct PostInput {
    body: String,
    reply_to: Option<ActionHash>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
struct Before {
    at: Timestamp,
    id: ActionHash,
}

#[derive(Serialize, Debug)]
struct OlderInput {
    before: Option<Before>,
    limit: Option<u32>,
}

#[derive(Deserialize, Debug)]
struct MessageView {
    id: ActionHash,
    body: String,
    created_at: Timestamp,
}

#[derive(Deserialize, Debug)]
struct OlderPage {
    messages: Vec<MessageView>,
    next: Option<Before>,
    missing: u32,
}

fn post(n: usize) -> PostInput {
    PostInput {
        body: format!("message {n}"),
        reply_to: None,
    }
}

fn bodies(messages: &[MessageView]) -> Vec<String> {
    messages.iter().map(|m| m.body.clone()).collect()
}

fn expected(range: std::ops::Range<usize>) -> Vec<String> {
    range.map(|n| format!("message {n}")).collect()
}

/// Read every page from the newest, `limit` at a time.
async fn whole<F, R>(limit: u32, mut older: F) -> Vec<String>
where
    F: FnMut(OlderInput) -> R,
    R: std::future::Future<Output = OlderPage>,
{
    let mut before = None;
    let mut out: Vec<String> = Vec::new();
    loop {
        let input = OlderInput {
            before,
            limit: Some(limit),
        };
        let page = older(input).await;
        assert!(
            page.messages.len() <= limit as usize,
            "a page keeps its size"
        );
        assert_eq!(page.missing, 0, "everything is held here");
        out.splice(0..0, bodies(&page.messages));
        if page.next.is_none() {
            return out;
        }
        before = page.next;
    }
}

/// The newest page as the app shows it first, then what `older_messages` has before it.
fn oldest_of(newest: &[MessageView]) -> Before {
    let first = newest.first().expect("a page");
    Before {
        at: first.created_at,
        id: first.id.clone(),
    }
}

#[tokio::test(flavor = "multi_thread")]
async fn a_private_chat_reads_back_to_its_first_message() {
    let mut conductors = SweetConductorBatch::standard(2).await;
    let (cells, _seed) = chat_network(&mut conductors, "direct").await;
    let chat = |i: usize| cells[i].1.zome("messages");
    let chats: Vec<SweetCell> = cells.iter().map(|(_, c)| c.clone()).collect();
    let start = StartInput {
        members: vec![cells[1].1.agent_pubkey().clone()],
        title: None,
    };
    let () = conductors[0].call(&chat(0), "start_chat", start).await;
    await_consistency(&chats).await.expect("consistency");
    // Two people, turn about: Bob reads his own half from his chain and Ann's from the network.
    for n in 0..MANY {
        let who = if n < MANY - 6 { 0 } else { n % 2 };
        let _: ActionHash = conductors[who]
            .call(&chat(who), "post_message", post(n))
            .await;
    }
    await_consistency(&chats).await.expect("consistency");

    let newest: Vec<MessageView> = conductors[1].call(&chat(1), "list_messages", ()).await;
    assert_eq!(
        bodies(&newest),
        expected(MANY - 200..MANY),
        "the newest 200"
    );
    let input = OlderInput {
        before: Some(oldest_of(&newest)),
        limit: None,
    };
    let rest: OlderPage = conductors[1].call(&chat(1), "older_messages", input).await;
    assert_eq!(bodies(&rest.messages), expected(0..MANY - 200));
    assert!(rest.next.is_none(), "that was the start");

    for (who, limit) in [(0, 1_000), (1, 60)] {
        let conductor = &conductors[who];
        let zome = chat(who);
        let all = whole(limit, |input| {
            conductor.call(&zome, "older_messages", input)
        })
        .await;
        assert_eq!(all, expected(0..MANY), "{limit} a page");
    }
    common::shut_down(conductors).await;
}

#[tokio::test(flavor = "multi_thread")]
async fn a_project_chat_reads_back_to_its_first_message() {
    let net = Net::with_charter(2, 1, "whole-chats", charter("productive")).await;
    for n in 0..MANY {
        let who = if n < MANY - 6 { 0 } else { n % 2 };
        let _: ActionHash = net.call(who, "discussion", "post_message", post(n)).await;
    }
    net.settle().await;

    let newest: Vec<MessageView> = net.call(1, "discussion", "list_messages", ()).await;
    assert_eq!(
        bodies(&newest),
        expected(MANY - 200..MANY),
        "the newest 200"
    );
    let input = OlderInput {
        before: Some(oldest_of(&newest)),
        limit: None,
    };
    let rest: OlderPage = net.call(1, "discussion", "older_messages", input).await;
    assert_eq!(bodies(&rest.messages), expected(0..MANY - 200));
    assert!(rest.next.is_none(), "that was the start");

    let net_ref = &net;
    let all = whole(60, |input| {
        net_ref.call(0, "discussion", "older_messages", input)
    })
    .await;
    assert_eq!(all, expected(0..MANY));
    net.shut_down().await;
}
