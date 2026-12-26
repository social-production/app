//! Reads right after the app starts (ADR 0193). On 25 Dec 2026 a phone asked for fifty things in
//! its first half second, before it knew its own address on the relay. Every one failed.

use std::time::{Duration, Instant};

use holochain::prelude::ActionHash;

mod common;

use common::phones::World;
use common::waiting::until;

/// As many reads as a first page asks for at once.
const READS: usize = 40;
/// The whole request timeout: a question that was lost waits this long.
const LONGEST: Duration = Duration::from_secs(50);

#[tokio::test(flavor = "multi_thread")]
async fn no_read_fails_because_the_app_has_only_just_started() {
    let world = World::new("cold-start").await;
    let seed = world.seed().await;
    let space: ActionHash = seed.found_project().await.expect("a project");
    seed.write_profile("the seed").await.expect("a profile");

    let mut phone = world.phone().await;
    let met = until(LONGEST, || phone.sees_profile(&seed.person)).await;
    assert!(met.is_some(), "the phone never met the seed");

    phone.conductors[0].shutdown().await;
    phone.conductors[0].startup().await;
    let started = Instant::now();
    let reads = (0..READS).map(|i| {
        let (phone, seed, space) = (&phone, &seed, &space);
        async move {
            if i % 2 == 0 {
                phone.sees_profile(&seed.person).await.map(|_| ())
            } else {
                phone.reads_project(space).await
            }
        }
    });
    let answers = futures::future::join_all(reads).await;
    let failed: Vec<String> = answers.into_iter().filter_map(Result::err).collect();
    println!(
        "{READS} reads after a start: {} failed, all answered in {:.1} s",
        failed.len(),
        started.elapsed().as_secs_f32()
    );
    assert!(failed.is_empty(), "failed: {}, {}", failed.len(), failed[0]);
    assert!(started.elapsed() < LONGEST, "{:?}", started.elapsed());
    phone.close().await;
    seed.close_last().await;
}
