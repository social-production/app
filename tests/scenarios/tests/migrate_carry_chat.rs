//! ADR 0146 in a private chat: only members hold it, so the first member to update carries
//! everyone's messages. Ann never comes back; Bob's node brings her messages across, with her
//! as their author, and his reply to her still points at her message.

use archive::{carry_cell, migrate_cell, Moving};
use holochain::prelude::*;
use holochain::sweettest::{await_consistency, SweetCell, SweetConductorBatch};
use serde::{Deserialize, Serialize};

mod common;

use common::chats::chat_before_and_after;
use common::migrate::AsAgent;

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

#[derive(Deserialize, Debug)]
struct ReplyRef {
    id: ActionHash,
}

#[derive(Deserialize, Debug)]
struct MessageView {
    id: ActionHash,
    author: AgentPubKey,
    body: String,
    reply_to: Option<ReplyRef>,
}

async fn messages(c: &SweetConductorBatch, i: usize, cell: &SweetCell) -> Vec<MessageView> {
    c[i].call(&cell.zome("messages"), "list_messages", ()).await
}

/// Ann starts a chat with Bob and asks something; Bob replies to her message.
async fn talk(conductors: &SweetConductorBatch, old: &[SweetCell]) {
    let start = StartInput {
        members: vec![old[1].agent_pubkey().clone()],
        title: None,
    };
    let () = conductors[0]
        .call(&old[0].zome("messages"), "start_chat", start)
        .await;
    let post = |body: &str, reply_to| PostInput {
        body: body.into(),
        reply_to,
    };
    let hers: ActionHash = conductors[0]
        .call(
            &old[0].zome("messages"),
            "post_message",
            post("Apples on Saturday?", None),
        )
        .await;
    await_consistency(old).await.expect("consistency");
    let _: ActionHash = conductors[1]
        .call(
            &old[1].zome("messages"),
            "post_message",
            post("Yes, 10 am", Some(hers)),
        )
        .await;
    await_consistency(old).await.expect("consistency");
}

#[tokio::test(flavor = "multi_thread")]
async fn a_member_carries_a_private_chat_for_someone_who_never_updates() {
    let mut conductors = SweetConductorBatch::standard(2).await;
    let (old, new) = chat_before_and_after(&mut conductors, "direct").await;
    let (ann, bob) = (old[0].agent_pubkey().clone(), old[1].agent_pubkey().clone());
    talk(&conductors, &old).await;

    // Bob updates: his own records first, then everyone else's that only members hold.
    let calls = AsAgent {
        handle: conductors[1].raw_handle(),
        agent: bob.clone(),
    };
    let (from, to) = (old[1].cell_id(), new[1].cell_id());
    let own = Box::pin(migrate_cell(
        &calls,
        from,
        &calls,
        to,
        &mut Moving::default(),
    ))
    .await
    .expect("Bob's own");
    let carried = Box::pin(carry_cell(
        &calls,
        from,
        &calls,
        to,
        &[],
        &mut Moving::default(),
    ))
    .await
    .expect("carrying");
    assert!(
        carried.moved > 0 && carried.refused == 0,
        "Bob carries Ann's records: own {own:?}, carried {carried:?}"
    );
    await_consistency(&new[1..]).await.expect("consistency");
    let again = Box::pin(migrate_cell(
        &calls,
        from,
        &calls,
        to,
        &mut Moving::default(),
    ))
    .await
    .expect("Bob again");
    assert_eq!((again.waiting, again.refused), (0, 0), "{again:?}");

    let after = messages(&conductors, 1, &new[1]).await;
    let apples = after
        .iter()
        .find(|m| m.body == "Apples on Saturday?")
        .expect("Ann's message was carried");
    assert_eq!(apples.author, ann, "it is still Ann's");
    let reply = after
        .iter()
        .find(|m| m.body == "Yes, 10 am")
        .expect("Bob's reply moved");
    assert_eq!(reply.author, bob);
    assert_eq!(
        reply.reply_to.as_ref().map(|r| &r.id),
        Some(&apples.id),
        "the reply points at Ann's carried message"
    );
    common::shut_down(conductors).await;
}
