//! Joining a chat needs its invitation (SEEDLESS D5 gap 1): knowing the seed isn't enough. A
//! stranger with no admission, or one they signed themselves, is turned away at genesis; the
//! creator's admission lets them in, and the app's own `admit` makes one that works.

use holo_hash::AgentPubKeyB64;
use holochain::prelude::*;
use holochain::sweettest::{SweetAgents, SweetConductorBatch};

mod common;

fn join(seed: &str, role: RoleName, proof: Option<MembraneProof>) -> CreateCloneCellPayload {
    CreateCloneCellPayload {
        role_name: role,
        modifiers: DnaModifiersOpt::none().with_network_seed(seed.to_string()),
        membrane_proof: proof,
        name: Some("chat".into()),
    }
}

#[tokio::test(flavor = "multi_thread")]
async fn only_the_invited_join_a_chat() {
    let mut conductors = SweetConductorBatch::standard(2).await;
    let ann = SweetAgents::one(conductors[0].keystore()).await;
    let bob = SweetAgents::one(conductors[1].keystore()).await;
    // Strangers on Bob's conductor: a refused join still registers its cell, so each refusal
    // uses its own agent and app.
    let eve = SweetAgents::one(conductors[1].keystore()).await;
    let mal = SweetAgents::one(conductors[1].keystore()).await;
    let seed = format!(
        "{}.direct.abcdefghijklmnopqrstuv",
        AgentPubKeyB64::from(ann.clone())
    );
    let inbox = common::load_dna("conversation").await;
    let app = "sp".to_string();
    conductors[0]
        .setup_app_for_agent("sp", ann.clone(), std::slice::from_ref(&inbox))
        .await
        .expect("ann installs");
    conductors[1]
        .setup_app_for_agent("sp", bob.clone(), std::slice::from_ref(&inbox))
        .await
        .expect("bob installs");
    for (id, agent) in [("eve", &eve), ("mal", &mal)] {
        conductors[1]
            .setup_app_for_agent(id, agent.clone(), std::slice::from_ref(&inbox))
            .await
            .expect("a stranger installs");
    }

    let ann_chat = conductors[0]
        .create_clone_cell(&app, join(&seed, inbox.dna_hash().to_string(), None))
        .await
        .expect("the creator needs no invitation");

    let none = conductors[1]
        .create_clone_cell(
            &"eve".to_string(),
            join(&seed, inbox.dna_hash().to_string(), None),
        )
        .await;
    assert!(none.is_err(), "the seed alone lets nobody in");

    let forged = common::chats::admission(&conductors, 1, &mal, &seed, &mal).await;
    let own = conductors[1]
        .create_clone_cell(
            &"mal".to_string(),
            join(&seed, inbox.dna_hash().to_string(), Some(forged)),
        )
        .await;
    assert!(own.is_err(), "nobody admits themselves");

    // Ann's app makes the admission, as it does when she invites him.
    let cell = conductors[0]
        .get_sweet_cell(ann_chat.cell_id)
        .expect("ann's chat");
    let proof: SerializedBytes = conductors[0]
        .call(&cell.zome("messages"), "admit", bob.clone())
        .await;
    conductors[1]
        .create_clone_cell(
            &app,
            join(
                &seed,
                inbox.dna_hash().to_string(),
                Some(std::sync::Arc::new(proof)),
            ),
        )
        .await
        .expect("Ann's admission lets Bob in");
}
