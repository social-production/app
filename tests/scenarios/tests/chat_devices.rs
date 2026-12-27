//! Private chats on every device a person has (ADR 0175): one invitation, sealed to the person's
//! letterbox, opens and lets in each of their devices, and a device invites as its person.

use holo_hash::AgentPubKeyB64;
use holochain::prelude::*;
use holochain::sweettest::{await_consistency, SweetAgents, SweetCell, SweetConductorBatch};
use serde::{Deserialize, Serialize};

mod common;

use common::devices::{import_key, install, letterbox, proof_with, step};

#[derive(Serialize, Debug)]
struct InviteInput {
    to: AgentPubKey,
    seed: String,
    proof: Option<SerializedBytes>,
}

#[derive(Deserialize, Debug)]
struct Invitation {
    from: AgentPubKey,
    seed: String,
    proof: Option<SerializedBytes>,
}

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
struct MessageView {
    author: AgentPubKey,
    body: String,
}

#[derive(Serialize, Debug)]
struct PrefsInput {
    pinned: Option<bool>,
    muted: Option<bool>,
    hidden: Option<bool>,
}

#[derive(Deserialize, Debug)]
struct ChatSummary {
    unread: u32,
    pinned: bool,
    muted: bool,
}

struct Chats {
    conductors: SweetConductorBatch,
    /// Bob, Ann's phone, Ann's computer: their agent and inbox.
    who: Vec<(AgentPubKey, SweetCell)>,
}

impl Chats {
    async fn inbox(&self, i: usize) -> Vec<Invitation> {
        let zome = self.who[i].1.zome("messages");
        self.conductors[i].call(&zome, "inbox", ()).await
    }

    async fn join(&self, i: usize, seed: &str, proof: Option<SerializedBytes>) -> SweetCell {
        let clone = self.conductors[i]
            .raw_handle()
            .create_clone_cell(
                &format!("sp-{}", self.who[i].0),
                CreateCloneCellPayload {
                    role_name: "conversation".into(),
                    modifiers: DnaModifiersOpt::none().with_network_seed(seed.to_string()),
                    membrane_proof: proof.map(std::sync::Arc::new),
                    name: Some("chat".into()),
                },
            )
            .await
            .expect("join the chat");
        self.conductors[i]
            .get_sweet_cell(clone.cell_id)
            .expect("chat cell")
    }

    /// `i` starts a chat with `with` and invites them (and their own other devices).
    async fn start(&self, i: usize, seed: &str, with: &AgentPubKey, me: &AgentPubKey) -> SweetCell {
        let inbox = self.who[i].1.zome("messages");
        let own: Option<SerializedBytes> = self.conductors[i]
            .call(&inbox, "joining", seed.to_string())
            .await;
        let chat = self.join(i, seed, own).await;
        let zome = chat.zome("messages");
        let input = StartInput {
            members: vec![with.clone()],
            title: Some("Seeds".into()),
        };
        let _: () = self.conductors[i].call(&zome, "start_chat", input).await;
        let admission: SerializedBytes =
            self.conductors[i].call(&zome, "admit", with.clone()).await;
        for (to, proof) in [(with, Some(admission)), (me, None)] {
            let input = InviteInput {
                to: to.clone(),
                seed: seed.to_string(),
                proof,
            };
            let _: () = self.conductors[i].call(&inbox, "send_invite", input).await;
        }
        chat
    }

    async fn post(&self, i: usize, chat: &SweetCell, body: &str) -> ActionHash {
        let input = PostInput {
            body: body.into(),
            reply_to: None,
        };
        self.conductors[i]
            .call(&chat.zome("messages"), "post_message", input)
            .await
    }

    async fn read(&self, i: usize, chat: &SweetCell) -> Vec<(AgentPubKey, String)> {
        let all: Vec<MessageView> = self.conductors[i]
            .call(&chat.zome("messages"), "list_messages", ())
            .await;
        all.into_iter().map(|m| (m.author, m.body)).collect()
    }

    async fn inboxes_agree(&self) {
        await_consistency(self.who.iter().map(|(_, c)| c).collect::<Vec<_>>())
            .await
            .expect("inboxes");
    }
}

fn seed(creator: &AgentPubKey, kind: &str) -> String {
    format!(
        "{}.{kind}.abcdefghijklmnopqrstuv",
        AgentPubKeyB64::from(creator.clone())
    )
}

#[tokio::test(flavor = "multi_thread")]
#[allow(clippy::too_many_lines)] // one story, told in order
async fn one_invitation_lets_in_every_device() {
    let conductors = SweetConductorBatch::standard(3).await;
    let bob = SweetAgents::one(conductors[0].keystore()).await;
    let ann = SweetAgents::one(conductors[0].keystore()).await;
    let phone = SweetAgents::one(conductors[1].keystore()).await;
    let desk = SweetAgents::one(conductors[2].keystore()).await;
    let key = import_key(&conductors[1], [9; 32]).await;
    assert_eq!(key, import_key(&conductors[2], [9; 32]).await);
    let open = letterbox(&conductors, 0, &ann, &key).await;
    let on_phone = step(&conductors, 0, &ann, &ann, &phone).await;
    let on_desk = vec![
        on_phone.clone(),
        step(&conductors, 1, &phone, &ann, &desk).await,
    ];
    let dna = [(
        "conversation".to_string(),
        common::load_dna("conversation").await,
    )];
    let (a, b, c) = tokio::join!(
        install(&conductors, 0, &bob, &dna, None),
        install(
            &conductors,
            1,
            &phone,
            &dna,
            Some(proof_with(&ann, vec![on_phone], Some(open.clone())))
        ),
        install(
            &conductors,
            2,
            &desk,
            &dna,
            Some(proof_with(&ann, on_desk, Some(open)))
        ),
    );
    let mut who = Vec::new();
    for (agent, cells) in [(bob.clone(), a), (phone, b), (desk, c)] {
        who.push((agent, cells.expect("install").remove(0)));
    }
    conductors.exchange_peer_info().await;
    let net = Chats { conductors, who };
    // Each device makes itself and the letterbox known on its first call.
    #[allow(clippy::needless_range_loop)] // the conductor and its chat, by number
    for i in 0..3 {
        assert!(net.inbox(i).await.is_empty());
    }
    net.inboxes_agree().await;

    // Bob invites Ann once.
    let direct = seed(&bob, "direct");
    let mut chats = vec![net.start(0, &direct, &ann, &bob).await];
    net.inboxes_agree().await;
    for i in 1..3 {
        let mut found = net.inbox(i).await;
        assert_eq!(found.len(), 1, "device {i} opens the invitation");
        let one = found.remove(0);
        assert_eq!((&one.from, &one.seed), (&bob, &direct));
        chats.push(net.join(i, &one.seed, one.proof).await);
    }
    net.conductors.exchange_peer_info().await;
    await_consistency(&chats).await.expect("who is in the chat");
    net.post(0, &chats[0], "hello").await;
    await_consistency(&chats).await.expect("chat");
    net.post(1, &chats[1], "from the phone").await;
    let second = net.post(2, &chats[2], "from the computer").await;
    await_consistency(&chats).await.expect("chat");
    let both = vec![
        (bob.clone(), "hello".to_string()),
        (ann.clone(), "from the phone".to_string()),
        (ann.clone(), "from the computer".to_string()),
    ];
    #[allow(clippy::needless_range_loop)] // the conductor and its chat, by number
    for i in 0..3 {
        assert_eq!(net.read(i, &chats[i]).await, both, "as {i} sees it");
    }
    // What is read, pinned and muted on the phone is so on the computer, and nobody else's.
    let phone = chats[1].zome("messages");
    let _: () = net.conductors[1].call(&phone, "mark_read", ()).await;
    let prefs = PrefsInput {
        pinned: Some(true),
        muted: Some(true),
        hidden: None,
    };
    let _: () = net.conductors[1].call(&phone, "set_prefs", prefs).await;
    await_consistency(&chats).await.expect("chat");
    for (i, own) in [(1, true), (2, true), (0, false)] {
        let s: ChatSummary = net.conductors[i]
            .call(&chats[i].zome("messages"), "summary", ())
            .await;
        assert_eq!((s.pinned, s.muted), (own, own), "settings as {i} sees them");
        assert_eq!(s.unread, if own { 0 } else { 2 }, "unread for {i}");
    }
    // The phone deletes what the computer wrote.
    let _: () = net.conductors[1]
        .call(&chats[1].zome("messages"), "delete_message", second)
        .await;
    await_consistency(&chats).await.expect("chat");
    assert_eq!(net.read(0, &chats[0]).await, both[..2]);

    // Ann's phone starts a group: Bob gets in on the phone's word, her computer on its pass.
    let group = seed(&ann, "group");
    let on_phone = net.start(1, &group, &bob, &ann).await;
    net.inboxes_agree().await;
    let find = |found: Vec<Invitation>| {
        found
            .into_iter()
            .find(|i| i.seed == group)
            .expect("the group's invitation")
    };
    let for_bob = find(net.inbox(0).await);
    assert_eq!(for_bob.from, ann, "Bob sees Ann, not her phone");
    let bobs = net.join(0, &group, for_bob.proof).await;
    let own = find(net.inbox(2).await);
    let on_desk = net.join(2, &group, own.proof).await;
    net.conductors.exchange_peer_info().await;
    let cells = [bobs, on_phone, on_desk];
    await_consistency(&cells)
        .await
        .expect("who is in the group");
    net.post(0, &cells[0], "hello Ann").await;
    await_consistency(&cells).await.expect("group");
    for (i, cell) in cells.iter().enumerate() {
        assert_eq!(
            net.read(i, cell).await,
            [(bob.clone(), "hello Ann".to_string())],
            "as {i} sees the group"
        );
    }
    common::shut_down(net.conductors).await;
}
