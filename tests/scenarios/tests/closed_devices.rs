//! Closed devices that are still listed (ADR 0187). A phone or computer that was switched off
//! stays on the bootstrap server's list for up to 20 minutes, as one that keeps everything. On
//! 24 Dec 2026 a phone that signed up beside one asked it for a record, waited 22 s, failed, and
//! went on dialling it for a quarter of an hour.

use std::time::{Duration, Instant};

use holochain::prelude::ActionHash;

mod common;

use common::phones::World;

/// New people, one after another, each on a device that has never seen the closed ones.
const SIGN_UPS: usize = 6;
/// A dial to a device that isn't there takes 22 s: nobody may wait for one.
const LONGEST: Duration = Duration::from_secs(20);

fn number(name: &str, default: usize) -> usize {
    std::env::var(name).map_or(default, |v| v.parse().expect("a number"))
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
        let started = Instant::now();
        let phone = if number("LIGHT", 1) == 1 {
            world.phone().await
        } else {
            world.desktop().await
        };
        let opened = started.elapsed();
        let profile = phone.write_profile(&format!("person {i}")).await;
        let named = started.elapsed();
        // Reads the project's charter, which only the seed holds.
        // Tried again as a person would: in the first seconds a device may know nobody there yet.
        let mut joined = phone.join_project(&space).await;
        while joined.is_err() && started.elapsed() < named + LONGEST {
            tokio::time::sleep(Duration::from_secs(1)).await;
            joined = phone.join_project(&space).await;
        }
        let done = started.elapsed();
        println!(
            "sign-up {i} beside {closed} closed: opened {:.1} s, name {:.1} s, joined {:.1} s; {profile:?} {joined:?}",
            opened.as_secs_f32(),
            (named - opened).as_secs_f32(),
            (done - named).as_secs_f32(),
        );
        if profile.is_err() || joined.is_err() || done - opened > LONGEST {
            slow.push((i, (done - opened).as_secs(), profile.err(), joined.err()));
        }
        phone.close().await;
    }
    seed.close_last().await;
    assert!(slow.is_empty(), "sign-ups that failed or waited: {slow:?}");
}
