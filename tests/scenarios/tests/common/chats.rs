//! A chat clone for the conversation scenarios (ADR 0043): every conductor's agent has the
//! inbox (the base conversation cell) and the same chat. Everyone but the creator joins with the
//! creator's signed admission as the membrane proof, as the app does (SEEDLESS D5).

use holo_hash::AgentPubKeyB64;
use holochain::prelude::*;
use holochain::sweettest::{SweetAgents, SweetCell, SweetConductorBatch, SweetDnaFile};

/// The conversation integrity zome's `Admission`, signed over `(seed, joiner)`.
#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct Admission {
    pub inviter: AgentPubKey,
    pub by: Option<ActionHash>,
    pub signature: Signature,
    pub device: Option<(AgentPubKey, ActionHash)>,
}

/// `inviter`'s admission of `agent` to the chat seeded `seed`, as a membrane proof.
pub async fn admission(
    conductors: &SweetConductorBatch,
    i: usize,
    inviter: &AgentPubKey,
    seed: &str,
    agent: &AgentPubKey,
) -> MembraneProof {
    let data = ExternIO::encode((seed.to_string(), agent.clone())).expect("encode");
    let signature = conductors[i]
        .keystore()
        .sign(inviter.clone(), data.0.into())
        .await
        .expect("sign");
    let admission = Admission {
        inviter: inviter.clone(),
        by: None,
        signature,
        device: None,
    };
    let bytes = ExternIO::encode(admission).expect("admission").0;
    std::sync::Arc::new(SerializedBytes::from(UnsafeBytes::from(bytes)))
}

/// Each conductor's agent gets the inbox (the base conversation cell) and the chat clone seeded
/// `<first agent>.<kind>.<nonce>`. Returns `(inbox, chat)` per conductor, and the seed.
pub async fn chat_network(
    conductors: &mut SweetConductorBatch,
    kind: &str,
) -> (Vec<(SweetCell, SweetCell)>, String) {
    let mut agents = Vec::new();
    for i in 0..conductors.len() {
        agents.push(SweetAgents::one(conductors[i].keystore()).await);
    }
    let creator = agents[0].clone();
    let seed = format!(
        "{}.{kind}.abcdefghijklmnopqrstuv",
        AgentPubKeyB64::from(creator.clone())
    );
    let inbox = super::load_dna("conversation").await;
    let mut cells = Vec::new();
    for (i, agent) in agents.into_iter().enumerate() {
        let proof = if i == 0 {
            None
        } else {
            Some(admission(conductors, 0, &creator, &seed, &agent).await)
        };
        let app = conductors[i]
            .setup_app_for_agent("sp", agent, std::slice::from_ref(&inbox))
            .await
            .expect("install app");
        let clone = conductors[i]
            .create_clone_cell(
                &"sp".to_string(),
                CreateCloneCellPayload {
                    role_name: inbox.dna_hash().to_string(),
                    modifiers: DnaModifiersOpt::none().with_network_seed(seed.clone()),
                    membrane_proof: proof,
                    name: Some("chat".into()),
                },
            )
            .await
            .expect("join the chat");
        let chat = conductors[i]
            .get_sweet_cell(clone.cell_id)
            .expect("chat cell");
        cells.push((app.into_cells().remove(0), chat));
    }
    conductors.exchange_peer_info().await;
    (cells, seed)
}

/// The conversation DNA's properties plus a release name: a second network for the same chat.
#[derive(Serialize, Debug)]
struct Release {
    kind: String,
    release: String,
}

/// One chat on two conversation networks, before and after a reset (ADR 0131/0146): the same
/// agents and seed, the new DNA set apart by its properties. Returns (old chats, new chats).
pub async fn chat_before_and_after(
    conductors: &mut SweetConductorBatch,
    kind: &str,
) -> (Vec<SweetCell>, Vec<SweetCell>) {
    let mut agents = Vec::new();
    for i in 0..conductors.len() {
        agents.push(SweetAgents::one(conductors[i].keystore()).await);
    }
    let creator = agents[0].clone();
    let seed = format!(
        "{}.{kind}.abcdefghijklmnopqrstuv",
        AgentPubKeyB64::from(creator.clone())
    );
    let old = super::load_dna("conversation").await;
    let props = Release {
        kind: "conversation".into(),
        release: "after".into(),
    };
    let new = SweetDnaFile::from_bundle_with_overrides(
        &super::dna_path("conversation"),
        DnaModifiersOpt::none().with_properties(SerializedBytes::from(UnsafeBytes::from(
            ExternIO::encode(props).expect("props").0,
        ))),
    )
    .await
    .expect("new conversation dna");
    let (mut before, mut after) = (Vec::new(), Vec::new());
    for (i, agent) in agents.into_iter().enumerate() {
        let proof = if i == 0 {
            None
        } else {
            Some(admission(conductors, 0, &creator, &seed, &agent).await)
        };
        for (app, dna, cells) in [("old", &old, &mut before), ("new", &new, &mut after)] {
            conductors[i]
                .setup_app_for_agent(app, agent.clone(), std::slice::from_ref(dna))
                .await
                .expect("install app");
            let clone = conductors[i]
                .create_clone_cell(
                    &app.to_string(),
                    CreateCloneCellPayload {
                        role_name: dna.dna_hash().to_string(),
                        modifiers: DnaModifiersOpt::none().with_network_seed(seed.clone()),
                        membrane_proof: proof.clone(),
                        name: Some("chat".into()),
                    },
                )
                .await
                .expect("join the chat");
            cells.push(
                conductors[i]
                    .get_sweet_cell(clone.cell_id)
                    .expect("chat cell"),
            );
        }
    }
    conductors.exchange_peer_info().await;
    (before, after)
}
