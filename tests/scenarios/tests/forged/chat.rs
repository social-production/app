//! A group chat: words put in somebody's mouth, and somebody thrown out by who may not.

use holochain::prelude::*;
use holochain::sweettest::{await_consistency, SweetCell, SweetConductorBatch};
use serde::{Deserialize, Serialize};

use crate::common::chats::chat_network;
use crate::common::forger::{judged, none_counts, Forger, Forgery};

/// `messages_integrity` in `dna.yaml`, and its kinds.
const MESSAGES: u8 = 1;
const REMOVAL: u8 = 3;
const EDIT: u8 = 5;
const TO_INVITES: u8 = 0;
const TO_MESSAGES: u8 = 1;
const TO_REMOVALS: u8 = 4;
const TO_EDITS: u8 = 6;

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

#[derive(Serialize, Debug)]
struct Edit {
    message: ActionHash,
    body: String,
}

#[derive(Serialize, Debug)]
struct Removal {
    agent: AgentPubKey,
    by: Option<ActionHash>,
}

#[derive(Deserialize, Debug)]
struct MessageView {
    id: ActionHash,
    body: String,
}

#[derive(Deserialize, Debug)]
struct Summary {
    members: Vec<AgentPubKey>,
}

const SAID: &str = "I'll bring the ladder.";

fn post(body: &str) -> PostInput {
    PostInput {
        body: body.into(),
        reply_to: None,
    }
}

async fn settle(chats: &[SweetCell]) {
    await_consistency(chats).await.expect("chat consistency");
}

#[tokio::test(flavor = "multi_thread")]
async fn refused_chat_records_count_for_nobody() {
    let mut conductors = SweetConductorBatch::standard(3).await;
    let (cells, _) = chat_network(&mut conductors, "group").await;
    let chats: Vec<SweetCell> = cells.iter().map(|(_, c)| c.clone()).collect();
    let agent = |i: usize| chats[i].agent_pubkey().clone();
    let zome = |i: usize| chats[i].zome("messages");
    let start = StartInput {
        members: vec![agent(1), agent(2)],
        title: Some("Crew".into()),
    };
    let () = conductors[0].call(&zome(0), "start_chat", start).await;
    settle(&chats).await;
    let said: ActionHash = conductors[1]
        .call(&zome(1), "post_message", post(SAID))
        .await;
    settle(&chats).await;

    let mut who = Vec::new();
    for (i, chat) in chats.iter().enumerate() {
        who.push(Forger::new(&conductors[i], chat, "conversation", MESSAGES).await);
    }
    let (members, messages) = (
        who[0].base_of(TO_INVITES).await,
        who[1].base_of(TO_MESSAGES).await,
    );
    let edit = Edit {
        message: said.clone(),
        body: "I'm keeping the ladder.".into(),
    };
    let edit = who[2].entry(EDIT, edit).await;
    who[2].link(messages, edit.clone(), TO_EDITS, &[]).await;
    let removal = Removal {
        agent: agent(1),
        by: None,
    };
    let removal = who[2].entry(REMOVAL, removal).await;
    who[2]
        .link(members, removal.clone(), TO_REMOVALS, &[])
        .await;
    let made = vec![
        ("somebody else's chat message", edit),
        ("a removal by who may not", removal),
    ];
    let _: ActionHash = conductors[2]
        .call(&zome(2), "post_message", post("Hello"))
        .await;
    judged(&[&who[0], &who[1]], &made).await;

    let read: Vec<MessageView> = conductors[0].call(&zome(0), "list_messages", ()).await;
    let summary: Summary = conductors[0].call(&zome(0), "summary", ()).await;
    let body = read.iter().find(|m| m.id == said).map(|m| m.body.as_str());
    let counts = [body != Some(SAID), !summary.members.contains(&agent(1))];
    let found: Vec<Forgery> = made
        .into_iter()
        .zip(counts)
        .map(|((what, hash), counts)| Forgery { what, hash, counts })
        .collect();
    none_counts("chat", &found);
    crate::common::shut_down(conductors).await;
}
