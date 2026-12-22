//! ADR 0092: signing out of a device deletes its copy of the account, so the device first asks
//! whether a log-in elsewhere would bring all of it back. The answer must be "no" while nobody
//! else holds the chain, "no" for an older head, and true to its word: a restore after "yes"
//! ends at the very last action.

use std::time::Duration;

use holochain::conductor::conductor::InstallAppCommonFlags;
use holochain::prelude::*;
use holochain::sweettest::{
    DynSweetRendezvous, SweetConductor, SweetConductorConfig, SweetLocalRendezvous,
};

mod common;

/// A device as the app configures it: one holder is enough to restore from (ADR 0128).
async fn device(rendezvous: &DynSweetRendezvous, keys: Option<&SweetConductor>) -> SweetConductor {
    let mut config = SweetConductorConfig::rendezvous(true);
    config.restore_chain_quorum = 1;
    let keystore = keys.map(SweetConductor::keystore);
    SweetConductor::create_with_defaults(config, keystore, Some(rendezvous.clone())).await
}

async fn head(device: &SweetConductor, cell: &CellId) -> ActionHash {
    let head = device.raw_handle().own_chain_head(cell).await;
    head.expect("own head").expect("a chain")
}

/// What other nodes would give back now; not reaching anyone is "nothing".
async fn restorable(device: &SweetConductor, cell: &CellId) -> Option<ActionHash> {
    let found = device.raw_handle().restorable_chain_head(cell).await;
    found.ok().flatten()
}

async fn saved(device: &SweetConductor, cell: &CellId) -> bool {
    for _ in 0..240 {
        if restorable(device, cell).await == Some(head(device, cell).await) {
            return true;
        }
        tokio::time::sleep(Duration::from_millis(500)).await;
    }
    false
}

/// Restore `agent`'s account from the network, as the 24 words do on a new computer.
async fn log_in(device: &mut SweetConductor, agent: &AgentPubKey, dnas: &[DnaFile]) {
    let restore = InstallAppCommonFlags {
        restore_from_dht: true,
        ..Default::default()
    };
    device
        .install_app("sp", Some(agent.clone()), dnas, Some(restore))
        .await
        .expect("log in");
    let id = "sp".to_string();
    for _ in 0..240 {
        let info = device.raw_handle().get_app_info(&id).await;
        let status = info.expect("app info").map(|app| app.status);
        if status == Some(AppStatus::Disabled(DisabledAppReason::NeverStarted)) {
            return;
        }
        tokio::time::sleep(Duration::from_millis(500)).await;
    }
    panic!("the log-in never finished");
}

#[tokio::test(flavor = "multi_thread")]
async fn a_device_lets_go_only_of_a_chain_others_hold_to_its_head() {
    let rendezvous = SweetLocalRendezvous::new().await;
    let dna = common::load_dna("directory").await;
    let dnas = std::slice::from_ref(&dna);

    // Alice signs up on her computer with nobody else there. Her own node doesn't count, nor
    // does a second account on it (the desktop's archivist).
    let mut desktop = Box::pin(device(&rendezvous, None)).await;
    let app = desktop.setup_app("sp", dnas).await.expect("alice");
    let alice = app.into_cells().remove(0);
    let archivist = desktop
        .setup_app("archivist", dnas)
        .await
        .expect("archivist");
    let archivist = archivist.into_cells().remove(0);
    let _: ActionHash = desktop
        .call(&alice.zome("health"), "post_heartbeat", "one".to_string())
        .await;
    tokio::time::sleep(Duration::from_secs(5)).await;
    assert_eq!(restorable(&desktop, alice.cell_id()).await, None);

    // The seed comes up and takes everything in.
    let mut seed = Box::pin(device(&rendezvous, None)).await;
    let keeper = seed.setup_app("keeper", dnas).await.expect("keeper");
    let keeper = keeper.into_cells().remove(0);
    seed.declare_full_storage_arcs(dna.dna_hash()).await;
    assert!(saved(&desktop, alice.cell_id()).await, "never saved");

    // With the seed gone again, new actions stay on the desktop: the older head isn't enough.
    // A block is a private entry, which other nodes only hold the action of.
    let before = head(&desktop, alice.cell_id()).await;
    seed.shutdown().await;
    let _: () = desktop
        .call(
            &alice.zome("identity"),
            "block",
            archivist.agent_pubkey().clone(),
        )
        .await;
    let last = head(&desktop, alice.cell_id()).await;
    assert_ne!(before, last);
    assert_ne!(
        restorable(&desktop, alice.cell_id()).await,
        Some(last.clone())
    );

    // Back up, it catches up to the head, private entry included.
    seed.startup().await;
    assert!(saved(&desktop, alice.cell_id()).await, "never caught up");
    let last = head(&desktop, alice.cell_id()).await;

    // Alice signs out, and logs in on another computer: all of it is there.
    let id = "sp".to_string();
    let conductor = desktop.raw_handle();
    conductor.uninstall_app(&id, false).await.expect("sign out");
    let mut other = Box::pin(device(&rendezvous, Some(&desktop))).await;
    log_in(&mut other, alice.agent_pubkey(), dnas).await;
    assert_eq!(head(&other, alice.cell_id()).await, last);

    drop(keeper);
    for device in [&mut other, &mut desktop, &mut seed] {
        device.shutdown().await;
    }
}
