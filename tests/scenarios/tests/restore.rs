//! ADR 0128: logging in on a new device brings the person's history over and never starts a
//! second chain. Today one node (the seed) holds most people's history, so a restore must
//! complete with one holder, and it must carry on from that holder's head.
//!
//! A is the seed: it hosts alice and another person (as live hosts the archivist and everyone
//! else), with full arc. Alice's log-in on a desktop (B) first retires A's hosted copy, then
//! restores from what A still holds.

use std::time::Duration;

use holochain::conductor::conductor::InstallAppCommonFlags;
use holochain::prelude::*;
use holochain::sweettest::{
    SweetAgents, SweetConductor, SweetConductorConfig, SweetLocalRendezvous,
};

mod common;

struct Seed {
    conductor: SweetConductor,
    alice: AgentPubKey,
    /// The sequence number of alice's last heartbeat on the seed.
    head: u32,
    /// Actions one heartbeat writes (its entry and its link).
    step: u32,
    dna: DnaFile,
    rendezvous: holochain::sweettest::DynSweetRendezvous,
}

/// The seed with alice's history (two heartbeats), her hosted copy already retired.
async fn seed_with_alice() -> Seed {
    let rendezvous = SweetLocalRendezvous::new().await;
    let dna = common::load_dna("directory").await;
    let mut conductor = SweetConductor::from_config_rendezvous(
        SweetConductorConfig::rendezvous(true),
        rendezvous.clone(),
    )
    .await;
    // Someone else stays hosted, so the seed keeps the network's data once alice moves.
    conductor
        .setup_app("keeper", std::slice::from_ref(&dna))
        .await
        .expect("keeper");
    let alice = SweetAgents::one(conductor.keystore()).await;
    let app = conductor
        .setup_app_for_agent("alice", alice.clone(), std::slice::from_ref(&dna))
        .await
        .expect("alice");
    conductor.declare_full_storage_arcs(dna.dna_hash()).await;
    let cell = app.into_cells().remove(0);
    let zome = cell.zome("health");
    let first: ActionHash = conductor
        .call(&zome, "post_heartbeat", "one".to_string())
        .await;
    let last: ActionHash = conductor
        .call(&zome, "post_heartbeat", "two".to_string())
        .await;
    let record: Option<Record> = conductor.call(&zome, "get_heartbeat", last).await;
    let head = record.expect("alice's heartbeat").action().action_seq();
    let before: Option<Record> = conductor.call(&zome, "get_heartbeat", first).await;
    let step = head
        - before
            .expect("alice's first heartbeat")
            .action()
            .action_seq();
    // The log-in retires the hosted copy first (`/account/retire`): it uninstalls alice here.
    conductor
        .raw_handle()
        .uninstall_app(&"alice".to_string(), true)
        .await
        .expect("retire alice's hosted copy");
    Seed {
        conductor,
        alice,
        head,
        step,
        dna,
        rendezvous,
    }
}

/// A new desktop with alice's key (her phrase) and `quorum`, restoring her app.
async fn desktop(seed: &Seed, quorum: u8) -> SweetConductor {
    let mut config = SweetConductorConfig::rendezvous(true);
    config.restore_chain_quorum = quorum;
    let mut conductor = SweetConductor::create_with_defaults(
        config,
        Some(seed.conductor.keystore()),
        Some(seed.rendezvous.clone()),
    )
    .await;
    conductor
        .install_app(
            "sp",
            Some(seed.alice.clone()),
            std::slice::from_ref(&seed.dna),
            Some(InstallAppCommonFlags {
                restore_from_dht: true,
                ..Default::default()
            }),
        )
        .await
        .expect("install with restore");
    conductor
}

async fn status(conductor: &SweetConductor) -> AppStatus {
    conductor
        .raw_handle()
        .get_app_info(&"sp".to_string())
        .await
        .expect("app info")
        .expect("installed")
        .status
}

/// The production setting (`RESTORE_CHAIN_QUORUM`, the gateway's `restore_chain_quorum`).
#[tokio::test(flavor = "multi_thread")]
async fn a_log_in_restores_from_the_one_node_that_holds_the_history() {
    let seed = Box::pin(seed_with_alice()).await;
    let mut b = desktop(&seed, 1).await;
    let mut restored = false;
    for _ in 0..240 {
        if status(&b).await == AppStatus::Disabled(DisabledAppReason::NeverStarted) {
            restored = true;
            break;
        }
        tokio::time::sleep(Duration::from_millis(500)).await;
    }
    assert!(
        restored,
        "the restore never finished: {:?}",
        status(&b).await
    );
    b.enable_app("sp".to_string()).await.expect("enable");
    // The desktop carries on from the seed's head: no second chain.
    let cell_id = CellId::new(seed.dna.dna_hash().clone(), seed.alice.clone());
    let cell = b.get_sweet_cell(cell_id).expect("alice's cell");
    let next: ActionHash = b
        .call(&cell.zome("health"), "post_heartbeat", "three".to_string())
        .await;
    let record: Option<Record> = b.call(&cell.zome("health"), "get_heartbeat", next).await;
    assert_eq!(
        record.expect("new heartbeat").action().action_seq(),
        seed.head + seed.step
    );
    b.shutdown().await;
    let mut seed = seed;
    seed.conductor.shutdown().await;
}

/// Holochain's default of 2 is why logging in forked on 1 Dec: with one holder it never ends.
#[tokio::test(flavor = "multi_thread")]
async fn the_default_quorum_never_finishes_with_one_holder() {
    let seed = Box::pin(seed_with_alice()).await;
    let mut b = desktop(&seed, 2).await;
    tokio::time::sleep(Duration::from_mins(1)).await;
    assert_eq!(status(&b).await, AppStatus::AwaitingRestore);
    b.shutdown().await;
    let mut seed = seed;
    seed.conductor.shutdown().await;
}
