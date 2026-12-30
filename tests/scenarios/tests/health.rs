//! M0 platform check in miniature: two agents on two conductors share each DNA.

use holochain::prelude::*;
use holochain::sweettest::{await_consistency, SweetConductorBatch};

mod common;

#[tokio::test(flavor = "multi_thread")]
async fn heartbeat_gossips_between_two_agents() {
    for dna_name in ["directory", "project", "conversation"] {
        let dna = common::load_dna(dna_name).await;
        let mut conductors = SweetConductorBatch::standard(2).await;
        let apps = conductors
            .setup_app("sp", &[dna])
            .await
            .expect("install app");
        conductors.exchange_peer_info().await;
        let cells = apps.cells_flattened();
        let (alice, bob) = (cells[0].zome("health"), cells[1].zome("health"));

        let pong: String = conductors[0].call(&alice, "ping", ()).await;
        assert_eq!(pong, "pong");

        let posted: ActionHash = conductors[0]
            .call(&alice, "post_heartbeat", "hello from alice".to_string())
            .await;
        await_consistency(&cells).await.expect("consistency");

        let seen: Vec<ActionHash> = conductors[1].call(&bob, "list_heartbeats", ()).await;
        assert_eq!(
            seen,
            vec![posted],
            "bob sees alice's heartbeat in {dna_name}"
        );
        common::shut_down(conductors).await;
    }
}

#[tokio::test(flavor = "multi_thread")]
async fn rejects_blank_heartbeat() {
    let dna = common::load_dna("directory").await;
    let mut conductors = SweetConductorBatch::standard(1).await;
    let apps = conductors
        .setup_app("sp", &[dna])
        .await
        .expect("install app");
    let cell = &apps.cells_flattened()[0];

    let result: Result<ActionHash, _> = conductors[0]
        .call_fallible(&cell.zome("health"), "post_heartbeat", "   ".to_string())
        .await;
    assert!(result.is_err(), "blank notes fail validation");
    common::shut_down(conductors).await;
}

#[derive(serde::Deserialize, Debug)]
struct Announced {
    note: String,
    author: AgentPubKey,
}

/// "Help the network" (ADR 0094): a desktop's announced bootstrap server reaches the others.
#[tokio::test(flavor = "multi_thread")]
async fn announced_servers_reach_other_agents() {
    let dna = common::load_dna("directory").await;
    let mut conductors = SweetConductorBatch::standard(2).await;
    let apps = conductors
        .setup_app("sp", &[dna])
        .await
        .expect("install app");
    conductors.exchange_peer_info().await;
    let cells = apps.cells_flattened();
    let (alice, bob) = (cells[0].zome("health"), cells[1].zome("health"));

    let note = r#"{"bootstrap":"http://203.0.113.5:8787","relay":"http://203.0.113.5:8787"}"#;
    let _: ActionHash = conductors[0]
        .call(&alice, "announce_server", note.to_string())
        .await;
    let too_long: Result<ActionHash, _> = conductors[0]
        .call_fallible(&alice, "announce_server", "x".repeat(281))
        .await;
    assert!(too_long.is_err(), "long notes are refused");
    await_consistency(&cells).await.expect("consistency");

    let heard: Vec<Announced> = conductors[1].call(&bob, "list_servers", ()).await;
    assert_eq!(heard.len(), 1);
    assert_eq!(heard[0].note, note);
    assert_eq!(&heard[0].author, cells[0].agent_pubkey());
    let heartbeats: Vec<ActionHash> = conductors[1].call(&bob, "list_heartbeats", ()).await;
    assert!(heartbeats.is_empty(), "announcements are not heartbeats");
    common::shut_down(conductors).await;
}

/// The Network page (ADR 0132): each node's newest note reaches the others, once per node.
#[tokio::test(flavor = "multi_thread")]
async fn announced_nodes_list_once_each_newest_first() {
    let dna = common::load_dna("directory").await;
    let mut conductors = SweetConductorBatch::standard(2).await;
    let apps = conductors
        .setup_app("sp", &[dna])
        .await
        .expect("install app");
    conductors.exchange_peer_info().await;
    let cells = apps.cells_flattened();
    let (alice, bob) = (cells[0].zome("health"), cells[1].zome("health"));

    let old = r#"{"kind":"desktop","storage":"slice"}"#;
    let new = r#"{"kind":"desktop","storage":"everything","heldBytes":412}"#;
    let _: ActionHash = conductors[0]
        .call(&alice, "announce_node", old.to_string())
        .await;
    let _: ActionHash = conductors[0]
        .call(&alice, "announce_node", new.to_string())
        .await;
    let _: ActionHash = conductors[1]
        .call(&bob, "announce_node", r#"{"kind":"seed"}"#.to_string())
        .await;
    let too_long: Result<ActionHash, _> = conductors[0]
        .call_fallible(&alice, "announce_node", "x".repeat(401))
        .await;
    assert!(too_long.is_err(), "long notes are refused");
    await_consistency(&cells).await.expect("consistency");

    let heard: Vec<Announced> = conductors[1].call(&bob, "list_nodes", ()).await;
    assert_eq!(heard.len(), 2, "one entry per node");
    let alice_note = heard
        .iter()
        .find(|a| &a.author == cells[0].agent_pubkey())
        .expect("alice listed");
    assert_eq!(alice_note.note, new, "a node's newest note wins");
    let servers: Vec<Announced> = conductors[1].call(&bob, "list_servers", ()).await;
    assert!(servers.is_empty(), "node notes are not servers");
    common::shut_down(conductors).await;
}

/// What relays do now (ADR 0209): each relay's newest note reaches the others with who wrote it, so
/// that readers can leave out whoever members didn't approve.
#[tokio::test(flavor = "multi_thread")]
async fn relays_say_what_they_do_now() {
    let dna = common::load_dna("directory").await;
    let mut conductors = SweetConductorBatch::standard(2).await;
    let apps = conductors
        .setup_app("sp", &[dna])
        .await
        .expect("install app");
    conductors.exchange_peer_info().await;
    let cells = apps.cells_flattened();
    let (alice, bob) = (cells[0].zome("health"), cells[1].zome("health"));

    let on = r#"{"wakes":false,"calls":true,"at":"101.180.1.2:3478","key":"k"}"#;
    let off = r#"{"wakes":false,"calls":false}"#;
    for note in [on, off] {
        let _: ActionHash = conductors[0]
            .call(&alice, "announce_relay", note.to_string())
            .await;
    }
    let too_long: Result<ActionHash, _> = conductors[0]
        .call_fallible(&alice, "announce_relay", "x".repeat(281))
        .await;
    assert!(too_long.is_err(), "long notes are refused");
    await_consistency(&cells).await.expect("consistency");

    let heard: Vec<Announced> = conductors[1].call(&bob, "list_relay_notes", ()).await;
    assert_eq!(heard.len(), 1, "one note per relay");
    assert_eq!(heard[0].note, off, "turned off, it says so");
    assert_eq!(&heard[0].author, cells[0].agent_pubkey());
    let nodes: Vec<Announced> = conductors[1].call(&bob, "list_nodes", ()).await;
    assert!(nodes.is_empty(), "relay notes are not nodes");
    common::shut_down(conductors).await;
}
