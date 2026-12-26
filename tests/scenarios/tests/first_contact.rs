//! A device that joins a long-running seed (ADR 0178): Holochain drops messages from an address
//! it knows no agent at, and a new connection only introduces the agents of one network. In its
//! other networks the seed answers once it next asks the bootstrap server who is there. That wait
//! doubles up to five minutes by default, so signing up in an app hung for a minute and failed.

use std::time::{Duration, Instant};

use holochain::prelude::*;
use holochain::sweettest::{SweetConductor, SweetConductorConfig, SweetLocalRendezvous};

mod common;

/// The gateway's `BOOTSTRAP_POLL_MAX_MS` (services/gateway/src/node/mod.rs).
const POLL_MAX_MS: u32 = 10_000;
/// Long enough for the default wait to grow past a minute.
const SEED_RUNS_FOR: Duration = Duration::from_secs(80);
const NETWORKS: [&str; 3] = ["one", "two", "three"];

fn config(poll_max_ms: u32) -> SweetConductorConfig {
    SweetConductorConfig::rendezvous(true).tune_network_config(|n| {
        let mut advanced = n.advanced.take().unwrap_or_else(|| serde_json::json!({}));
        advanced["coreBootstrap"] =
            serde_json::json!({ "backoffMinMs": 5_000, "backoffMaxMs": poll_max_ms });
        n.advanced = Some(advanced);
    })
}

#[tokio::test(flavor = "multi_thread")]
async fn a_new_device_is_answered_in_every_network_at_once() {
    let max = std::env::var("POLL_MAX_MS").map_or(POLL_MAX_MS, |v| v.parse().expect("ms"));
    let rendezvous = SweetLocalRendezvous::new().await;
    let mut dnas = Vec::new();
    for name in NETWORKS {
        dnas.push(common::dna_with("directory", format!("first-contact-{name}")).await);
    }
    let mut seed = SweetConductor::from_config_rendezvous(config(max), rendezvous.clone()).await;
    let cells = seed
        .setup_app("sp", &dnas)
        .await
        .expect("seed")
        .into_cells();
    let mut posted = Vec::new();
    for (cell, dna) in cells.iter().zip(&dnas) {
        seed.declare_full_storage_arcs(dna.dna_hash()).await;
        let hash: ActionHash = seed
            .call(&cell.zome("health"), "post_heartbeat", "here".to_string())
            .await;
        posted.push(hash);
    }
    tokio::time::sleep(SEED_RUNS_FOR).await;

    let mut device = SweetConductor::from_config_rendezvous(config(300_000), rendezvous).await;
    common::compile_ahead(&device, &dnas).await;
    let started = Instant::now();
    let cells = device
        .setup_app("sp", &dnas)
        .await
        .expect("app")
        .into_cells();
    let mut waits = vec![None; posted.len()];
    while waits.contains(&None) && started.elapsed() < Duration::from_mins(3) {
        for (i, cell) in cells.iter().enumerate() {
            if waits[i].is_some() {
                continue;
            }
            let zome = cell.zome("health");
            let ask = device.call_fallible::<_, Vec<ActionHash>>(&zome, "list_heartbeats", ());
            // A dropped question is only answered when it's asked again.
            if let Ok(Ok(seen)) = tokio::time::timeout(Duration::from_secs(2), ask).await {
                if seen.contains(&posted[i]) {
                    waits[i] = Some(started.elapsed().as_secs());
                }
            }
        }
        tokio::time::sleep(Duration::from_millis(500)).await;
    }
    println!("seconds until the seed answered, per network: {waits:?} (polls every {max} ms)");
    assert!(
        waits.iter().all(|w| w.is_some_and(|s| s <= 30)),
        "a network stayed silent: {waits:?}"
    );
    seed.shutdown().await;
    device.shutdown().await;
}
