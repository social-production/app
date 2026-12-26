//! Deleting a private chat for yourself (ADR 0197): the copy on the device goes, the other person
//! keeps theirs, the inbox forgets it on every device, and a new chat works in its place.

use std::time::Duration;

use holo_hash::AgentPubKeyB64;
use holochain::conductor::api::CellInfo;
use holochain::prelude::*;
use holochain::sweettest::{
    await_consistency, SweetAgents, SweetCell, SweetConductor, SweetConductorBatch,
    SweetConductorConfig,
};
use serde::{Deserialize, Serialize};

mod common;

use common::chats::{admission, chat_network};
use common::devices::{import_key, install, letterbox, proof_with, step};

#[derive(Serialize, Debug)]
struct StartInput {
    members: Vec<AgentPubKey>,
    title: Option<String>,
}

#[derive(Serialize, Debug)]
struct InviteInput {
    to: AgentPubKey,
    seed: String,
    proof: Option<SerializedBytes>,
}

#[derive(Deserialize, Debug)]
struct Invitation {
    seed: String,
}

#[derive(Serialize, Debug)]
struct PostInput {
    body: String,
    reply_to: Option<ActionHash>,
}

#[derive(Deserialize, Debug)]
struct MessageView {
    body: String,
}

#[derive(Deserialize, Debug, PartialEq, Eq)]
struct Unsent {
    messages: u32,
    leaving: bool,
    joined: bool,
    request: bool,
}

#[derive(Deserialize, Debug)]
struct DeletedChat {
    seed: String,
}

#[derive(Serialize, Debug)]
struct DropInput {
    dna: DnaHash,
    running: bool,
}

async fn post(c: &SweetConductor, chat: &SweetCell, body: &str) {
    let input = PostInput {
        body: body.into(),
        reply_to: None,
    };
    let _: ActionHash = c.call(&chat.zome("messages"), "post_message", input).await;
}

async fn read(c: &SweetConductor, chat: &SweetCell) -> Vec<String> {
    let all: Vec<MessageView> = c.call(&chat.zome("messages"), "list_messages", ()).await;
    all.into_iter().map(|m| m.body).collect()
}

async fn start(c: &SweetConductor, chat: &SweetCell, with: &AgentPubKey) {
    let input = StartInput {
        members: vec![with.clone()],
        title: None,
    };
    let _: () = c.call(&chat.zome("messages"), "start_chat", input).await;
}

async fn inbox(c: &SweetConductor, cell: &SweetCell) -> Vec<String> {
    let all: Vec<Invitation> = c.call(&cell.zome("messages"), "inbox", ()).await;
    all.into_iter().map(|i| i.seed).collect()
}

async fn unsent(c: &SweetConductor, chat: &SweetCell) -> Unsent {
    c.call(&chat.zome("messages"), "unsent", ()).await
}

/// Wait until nothing of `chat` is unsent: receipts come a little after the messages.
async fn all_sent(c: &SweetConductor, chat: &SweetCell) {
    for _ in 0..60 {
        if unsent(c, chat).await.messages == 0 {
            return;
        }
        tokio::time::sleep(Duration::from_secs(1)).await;
    }
    panic!("still unsent: {:?}", unsent(c, chat).await);
}

/// The files `c` keeps for one network.
fn files(c: &SweetConductor, dna: &DnaHash) -> Vec<String> {
    let mut folders = vec![c.db_path().to_path_buf()];
    let mut found = Vec::new();
    while let Some(folder) = folders.pop() {
        for entry in std::fs::read_dir(folder).into_iter().flatten().flatten() {
            let name = entry.file_name().to_string_lossy().to_string();
            if entry.path().is_dir() {
                folders.push(entry.path());
            } else if name.contains(&dna.to_string()) {
                found.push(name);
            }
        }
    }
    found
}

async fn clones(c: &SweetConductor) -> usize {
    let app = c.raw_handle().get_app_info(&"sp".to_string()).await;
    let app = app.expect("app info").expect("installed");
    let cells = app.cell_info.values().flatten();
    cells.filter(|i| matches!(i, CellInfo::Cloned(_))).count()
}

#[tokio::test(flavor = "multi_thread")]
#[allow(clippy::too_many_lines)] // one story, told in order
async fn a_deleted_chat_is_gone_here_and_kept_there() {
    // What someone offline missed comes to them by gossip or by sending again, within some minutes by
    // default; either way they confirm it (vendor/README.md).
    let config = SweetConductorConfig::rendezvous(true).tune_conductor(|c| {
        c.min_publish_interval = Some(Duration::from_secs(5));
        c.publish_trigger_interval = Some(Duration::from_secs(5));
    });
    let mut net = SweetConductorBatch::from_config_rendezvous(2, config).await;
    let (cells, seed) = chat_network(&mut net, "direct").await;
    let (sam, ann) = (
        cells[0].1.agent_pubkey().clone(),
        cells[1].1.agent_pubkey().clone(),
    );
    let (at_sam, at_ann) = (&cells[0].1, &cells[1].1);
    start(&net[0], at_sam, &ann).await;
    let invite = InviteInput {
        to: ann.clone(),
        seed: seed.clone(),
        proof: None,
    };
    let _: () = net[0]
        .call(&cells[0].0.zome("messages"), "send_invite", invite)
        .await;
    await_consistency([at_sam, at_ann]).await.expect("chat");
    post(&net[0], at_sam, "hello").await;
    await_consistency([at_sam, at_ann]).await.expect("chat");
    post(&net[1], at_ann, "hello back").await;
    await_consistency([at_sam, at_ann]).await.expect("chat");
    await_consistency([&cells[0].0, &cells[1].0])
        .await
        .expect("inboxes");
    assert_eq!(inbox(&net[1], &cells[1].0).await, vec![seed.clone()]);
    all_sent(&net[1], at_ann).await;

    // What Sam's phone can't have yet is counted.
    net[0].shutdown().await;
    post(&net[1], at_ann, "are you there?").await;
    tokio::time::sleep(Duration::from_secs(3)).await;
    assert_eq!(unsent(&net[1], at_ann).await.messages, 1);
    net[0].startup().await;
    net.exchange_peer_info().await;
    all_sent(&net[1], at_ann).await;

    // Ann deletes it: first the note, then her copy.
    let dna = at_ann.dna_hash().clone();
    assert!(!files(&net[1], &dna).is_empty());
    let her_inbox = cells[1].0.zome("messages");
    let _: () = net[1]
        .call(&her_inbox, "delete_chats", vec![seed.clone()])
        .await;
    assert!(inbox(&net[1], &cells[1].0).await.is_empty());
    let input = DropInput {
        dna: dna.clone(),
        running: true,
    };
    let _: () = net[1].call(&her_inbox, "drop_chat", input).await;
    assert_eq!(files(&net[1], &dna), Vec::<String>::new());
    assert_eq!(clones(&net[1]).await, 0);

    // Sam keeps it, and can still write in it.
    post(&net[0], at_sam, "just me").await;
    assert_eq!(
        read(&net[0], at_sam).await,
        ["hello", "hello back", "are you there?", "just me"]
    );

    // A new chat between the same two, started by Ann as her app does.
    let again = format!(
        "{}.direct._abcdefghijklmnopqrstu",
        AgentPubKeyB64::from(ann.clone())
    );
    let proof = admission(&net, 1, &ann, &again, &sam).await;
    let mut fresh = Vec::new();
    for (i, proof) in [(0, Some(proof)), (1, None)] {
        let clone = net[i]
            .create_clone_cell(
                &"sp".to_string(),
                CreateCloneCellPayload {
                    role_name: cells[i].0.dna_hash().to_string(),
                    modifiers: DnaModifiersOpt::none().with_network_seed(again.clone()),
                    membrane_proof: proof,
                    name: Some("chat".into()),
                },
            )
            .await
            .expect("the new chat");
        fresh.push(net[i].get_sweet_cell(clone.cell_id).expect("cell"));
    }
    net.exchange_peer_info().await;
    start(&net[1], &fresh[1], &sam).await;
    await_consistency(&fresh).await.expect("new chat");
    post(&net[0], &fresh[0], "found you").await;
    await_consistency(&fresh).await.expect("new chat");
    post(&net[1], &fresh[1], "yes").await;
    await_consistency(&fresh).await.expect("new chat");
    for i in 0..2 {
        assert_eq!(read(&net[i], &fresh[i]).await, ["found you", "yes"]);
    }
    common::shut_down(net).await;
}

#[tokio::test(flavor = "multi_thread")]
async fn deleting_on_the_phone_is_known_on_the_computer() {
    let net = SweetConductorBatch::standard(2).await;
    let ann = SweetAgents::one(net[0].keystore()).await;
    let phone = SweetAgents::one(net[0].keystore()).await;
    let desk = SweetAgents::one(net[1].keystore()).await;
    let key = import_key(&net[0], [9; 32]).await;
    assert_eq!(key, import_key(&net[1], [9; 32]).await);
    let open = letterbox(&net, 0, &ann, &key).await;
    let on_phone = step(&net, 0, &ann, &ann, &phone).await;
    let on_desk = vec![on_phone.clone(), step(&net, 0, &phone, &ann, &desk).await];
    let dna = [(
        "conversation".to_string(),
        common::load_dna("conversation").await,
    )];
    let proofs = [vec![on_phone], on_desk].map(|p| Some(proof_with(&ann, p, Some(open.clone()))));
    let [first, second] = proofs;
    let a = install(&net, 0, &phone, &dna, first).await.expect("phone");
    let b = install(&net, 1, &desk, &dna, second).await.expect("desk");
    let cells = [a[0].clone(), b[0].clone()];
    net.exchange_peer_info().await;
    for (i, cell) in cells.iter().enumerate() {
        assert!(inbox(&net[i], cell).await.is_empty());
    }
    await_consistency(&cells).await.expect("inboxes");

    let seed = |n: &str| {
        format!(
            "{}.direct.{n}abcdefghijklmnopqrstu",
            AgentPubKeyB64::from(ann.clone())
        )
    };
    for n in ["a", "b"] {
        let note = InviteInput {
            to: ann.clone(),
            seed: seed(n),
            proof: None,
        };
        let _: () = net[0]
            .call(&cells[0].zome("messages"), "send_invite", note)
            .await;
    }
    let _: () = net[0]
        .call(&cells[0].zome("messages"), "delete_chats", vec![seed("a")])
        .await;
    await_consistency(&cells).await.expect("inboxes");
    let gone: Vec<DeletedChat> = net[1]
        .call(&cells[1].zome("messages"), "deleted_chats", ())
        .await;
    assert_eq!(gone.len(), 1);
    assert_eq!(gone[0].seed, seed("a"));
    assert_eq!(inbox(&net[1], &cells[1]).await, [seed("b")]);
    common::shut_down(net).await;
}
