//! "Help the network while charging" (ADR 0183): a phone that keeps only its owner's things keeps
//! everything for a while, serves others when no computer does, and goes back.

use std::time::Duration;

mod common;

use common::phones::{until, Device, World};

const SOON: Duration = Duration::from_mins(3);

/// What the phone does when it is put on the charger, and when it is taken off.
async fn help(phone: &Device, world: &World, on: bool) {
    for (_, dna) in &world.dnas {
        let node = phone.conductors[0].holochain_p2p();
        node.keep_everything(dna.dna_hash().clone(), on)
            .await
            .expect("switch");
    }
}

/// How many devices the server lists that keep everything, once that is `wanted`.
async fn keeping(world: &World, wanted: usize) -> Option<Duration> {
    until(SOON, || async {
        Ok(world.listed("directory").await.1 == wanted)
    })
    .await
}

#[tokio::test(flavor = "multi_thread")]
async fn a_phone_on_the_charger_serves_the_network() {
    let world = World::new("charger").await;
    let seed = world.seed().await;
    let writer = world.phone().await;
    writer.write_profile("Ann").await.expect("profile");
    let on_seed = until(SOON, || seed.sees_profile(&writer.person)).await;
    assert!(on_seed.is_some(), "the seed has it");
    let ann = writer.person.clone();
    writer.close().await;

    let helper = world.phone().await;
    assert_eq!(world.listed("directory").await.1, 1, "only the seed");
    help(&helper, &world, true).await;
    let copied = keeping(&world, 2).await;
    println!("on the charger: it keeps everything after {copied:?}");

    // No computer is left: a new phone reads it from the helper.
    seed.close().await;
    let reader = world.phone().await;
    let served = until(SOON, || reader.sees_profile(&ann)).await;
    println!("a new phone reads from it after {served:?}");

    help(&helper, &world, false).await;
    let light = keeping(&world, 0).await;
    println!("off the charger: it stopped saying so after {light:?}");
    reader.close().await;
    helper.close_last().await;
    assert!(copied.is_some(), "the helper never had everything");
    assert!(served.is_some(), "nobody served the new phone");
    assert!(light.is_some(), "the helper still says it keeps everything");
}
