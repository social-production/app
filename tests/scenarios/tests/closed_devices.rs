//! Closed devices that are still listed (ADR 0187). A phone or computer that was switched off
//! stays on the bootstrap server's list for up to 20 minutes, as one that keeps everything. On
//! 24 Dec 2026 a phone that signed up beside one asked it for a record, waited 22 s, failed, and
//! went on dialling it for a quarter of an hour.

use std::time::{Duration, Instant};

use holochain::prelude::ActionHash;

mod common;

use common::phones::{Device, World};

/// New people, one after another, each on a device that has never seen the closed ones.
const SIGN_UPS: usize = 4;
/// Before ADR 0187 each took 154 s and failed. Up to 25 s of this is a slow computer compiling the
/// zomes for the new device.
const LONGEST: Duration = Duration::from_mins(1);

fn number(name: &str, default: usize) -> usize {
    std::env::var(name).map_or(default, |v| v.parse().expect("a number"))
}

/// Join, and try again as a person would: in its first seconds a device may know nobody there.
async fn join(phone: &Device, space: &ActionHash) -> Result<(), String> {
    let started = Instant::now();
    loop {
        let joined = phone.join_project(space).await;
        if joined.is_ok() || started.elapsed() > LONGEST {
            return joined;
        }
        tokio::time::sleep(Duration::from_secs(1)).await;
    }
}

#[tokio::test(flavor = "multi_thread")]
async fn signing_up_does_not_wait_for_closed_devices() {
    let closed = number("CLOSED", 2);
    let world = World::new("closed").await;
    let seed = world.seed().await;
    let space: ActionHash = seed.found_project().await.expect("a project");
    world.closed_devices(closed).await;

    let mut slow = Vec::new();
    for i in 0..number("SIGN_UPS", SIGN_UPS) {
        let phone = world.desktop().await;
        let started = Instant::now();
        let profile = phone.write_profile(&format!("person {i}")).await;
        let named = started.elapsed();
        let joining = Instant::now();
        // Reads the project's charter, which only the seed holds.
        let joined = join(&phone, &space).await;
        println!(
            "sign-up {i} beside {closed} closed: name {:.1} s, joined {:.1} s; {profile:?} {joined:?}",
            named.as_secs_f32(),
            joining.elapsed().as_secs_f32(),
        );
        let took = started.elapsed();
        if profile.is_err() || joined.is_err() || took > LONGEST {
            slow.push((i, took.as_secs(), profile.err(), joined.err()));
        }
        phone.close().await;
    }
    seed.close_last().await;
    assert!(slow.is_empty(), "sign-ups that failed or waited: {slow:?}");
}
