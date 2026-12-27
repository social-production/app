//! A private chat between two phones, by the steps the app takes (`services/chats.ts`).

use std::time::Duration;

use holo_hash::AgentPubKeyB64;
use holochain::prelude::*;
use holochain::sweettest::SweetCell;

use super::phones::Device;

#[derive(Serialize, Debug)]
struct Invite {
    to: AgentPubKey,
    seed: String,
    proof: Option<SerializedBytes>,
}

#[derive(Deserialize, Debug)]
struct Invitation {
    seed: String,
    proof: Option<SerializedBytes>,
}

#[derive(Serialize, Debug)]
struct Start {
    members: Vec<AgentPubKey>,
    title: Option<String>,
}

#[derive(Serialize, Debug)]
struct Post {
    body: String,
    reply_to: Option<ActionHash>,
}

/// The network seed of a chat `creator` starts.
pub fn seed_of(creator: &AgentPubKey) -> String {
    let creator = AgentPubKeyB64::from(creator.clone());
    format!("{creator}.direct.abcdefghijklmnopqrstuv")
}

async fn open(device: &Device, seed: &str, proof: Option<SerializedBytes>) -> SweetCell {
    open_private(device, "conversation", seed, proof).await
}

/// This device's pass, as the private network `seed` asks for it.
pub async fn own_pass(device: &Device, seed: &str) -> Option<SerializedBytes> {
    let own: Result<Option<SerializedBytes>, _> = device
        .try_call(&device.inbox, "messages", "joining", seed.to_string())
        .await;
    own.expect("own pass")
}

/// Open the private network `seed`: a chat (`conversation`) or an event (`project`).
pub async fn open_private(
    device: &Device,
    role: &str,
    seed: &str,
    proof: Option<SerializedBytes>,
) -> SweetCell {
    let payload = CreateCloneCellPayload {
        role_name: role.into(),
        modifiers: DnaModifiersOpt::none().with_network_seed(seed.to_string()),
        membrane_proof: proof.map(std::sync::Arc::new),
        name: Some("private".into()),
    };
    let app = format!("sp-{}", device.agent);
    let handle = device.conductors[0].raw_handle();
    let clone = Box::pin(handle.create_clone_cell(&app, payload))
        .await
        .expect("open the private network");
    device.conductors[0]
        .get_sweet_cell(clone.cell_id)
        .expect("private cell")
}

/// `from` starts a chat with `with` and invites them.
pub async fn start(from: &Device, seed: &str, with: &AgentPubKey) -> SweetCell {
    let chat = open(from, seed, own_pass(from, seed).await).await;
    let begin = Start {
        members: vec![with.clone()],
        title: None,
    };
    let begun: Result<(), _> = from.try_call(&chat, "messages", "start_chat", begin).await;
    begun.expect("start the chat");
    let proof: Result<SerializedBytes, _> = from
        .try_call(&chat, "messages", "admit", with.clone())
        .await;
    let invite = Invite {
        to: with.clone(),
        seed: seed.to_string(),
        proof: Some(proof.expect("admission")),
    };
    // The other's letterbox is known once their first call reached the network.
    let mut sent = Err(String::new());
    for _ in 0..30 {
        let again = Invite {
            to: invite.to.clone(),
            seed: invite.seed.clone(),
            proof: invite.proof.clone(),
        };
        sent = from
            .try_call(&from.inbox, "messages", "send_invite", again)
            .await;
        if sent.is_ok() {
            break;
        }
        tokio::time::sleep(Duration::from_secs(1)).await;
    }
    let (): () = sent.expect("invite");
    chat
}

/// `who` opens the first invitation that arrives.
pub async fn accept(who: &Device, limit: Duration) -> Option<SweetCell> {
    let started = std::time::Instant::now();
    while started.elapsed() < limit {
        let found: Result<Vec<Invitation>, _> =
            who.try_call(&who.inbox, "messages", "inbox", ()).await;
        if let Some(one) = found.ok().and_then(|mut all| all.pop()) {
            return Some(open(who, &one.seed, one.proof).await);
        }
        tokio::time::sleep(Duration::from_secs(1)).await;
    }
    None
}

pub async fn post(from: &Device, chat: &SweetCell, body: &str) -> Result<ActionHash, String> {
    let post = Post {
        body: body.into(),
        reply_to: None,
    };
    from.try_call(chat, "messages", "post_message", post).await
}

/// `from` answers once the first message is there, as a person does: until the chat itself has
/// arrived, the app has nothing to answer in.
pub async fn answer(from: &Device, chat: &SweetCell, body: &str) {
    let first = super::waiting::until(Duration::from_mins(2), || reads(from, chat, 1)).await;
    assert!(first.is_some(), "the first message never came");
    post(from, chat, body).await.expect("answer");
}

/// Whether `who` reads `count` messages in the chat.
pub async fn reads(who: &Device, chat: &SweetCell, count: usize) -> Result<bool, String> {
    let all: Vec<serde::de::IgnoredAny> =
        who.try_call(chat, "messages", "list_messages", ()).await?;
    Ok(all.len() == count)
}
