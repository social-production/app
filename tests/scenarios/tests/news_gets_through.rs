//! What a computer writes reaches the others at once, also after a connection broke (ADR 0215).

use std::time::{Duration, Instant};

use holochain::prelude::DnaHash;
use kitsune2_api::{DynSpace, Timestamp, Url};

mod common;

use common::chat;
use common::phones::{Device, World};
use common::waiting::until;

const SOON: Duration = Duration::from_mins(4);
/// Told and fetched, not found by comparing: those rounds are a minute apart.
const AT_ONCE: Duration = Duration::from_secs(25);

async fn space(of: &Device, dna: &DnaHash) -> DynSpace {
    let network = of.conductors[0].holochain_p2p().clone();
    let space = network.test_kitsune().space_if_exists(dna.to_k2_space());
    space.await.expect("the network")
}

/// Where `who` is, once `at` knows it.
async fn address(at: &DynSpace, who: &Device) -> Url {
    let agent = who.agent.to_k2_agent();
    for _ in 0..120 {
        let known = at.peer_store().get(agent.clone()).await.expect("peers");
        if let Some(url) = known.and_then(|info| info.url.clone()) {
            return url;
        }
        tokio::time::sleep(Duration::from_millis(500)).await;
    }
    panic!("the seed never heard of the computer");
}

/// A connection broke, so the seed noted the computer as gone. The computer is there and says it
/// has something new.
#[tokio::test(flavor = "multi_thread")]
async fn news_from_a_computer_that_was_away_for_a_moment() {
    let world = World::new("away").await;
    let seed = world.seed().await;
    let computer = world.desktop().await;
    let dna = computer.commons.dna_hash().clone();
    let at_seed = space(&seed, &dna).await;
    let url = address(&at_seed, &computer).await;
    let first = computer.found_project().await.expect("a project");
    let arrived = until(SOON, || seed.shows_project(&first)).await;
    println!("before: on the seed after {arrived:?}");
    assert!(arrived.expect("it never arrived") < AT_ONCE);
    // What joining sent has settled.
    tokio::time::sleep(Duration::from_secs(20)).await;

    let now = Timestamp::now();
    let later = now + Duration::from_mins(20);
    let noted = at_seed.peer_meta_store().set_unresponsive(url, later, now);
    noted.await.expect("note it");
    let second = computer.found_project().await.expect("a project");
    let arrived = until(SOON, || seed.shows_project(&second)).await;
    println!("written after a broken connection: on the seed after {arrived:?}");
    computer.close().await;
    seed.close_last().await;
    assert!(arrived.expect("it never arrived") < AT_ONCE);
}

/// Ann writes at a computer to somebody who uses the website, whose account the seed keeps. The
/// computer and the seed are connected already, so nothing introduces them in the new chat.
#[tokio::test(flavor = "multi_thread")]
async fn a_first_message_to_somebody_on_the_website() {
    let world = World::new("website").await;
    let seed = world.seed().await;
    let ann = world.desktop().await;
    ann.write_profile("Ann").await.expect("profile");
    seed.write_profile("Bob").await.expect("profile");
    tokio::time::sleep(Duration::from_secs(20)).await;

    let mut took = Vec::new();
    for round in ["first", "second"] {
        let name = format!("{}{round}", chat::seed_of(&ann.person));
        let began = Instant::now();
        let hers = chat::start(&ann, &name, &seed.person).await;
        chat::post(&ann, &hers, "hello").await.expect("post");
        let his = chat::accept(&seed, SOON).await.expect("the invitation");
        println!(
            "{round}: the invitation was there after {:?}",
            began.elapsed()
        );
        let read = until(SOON, || chat::reads(&seed, &his, 1)).await;
        println!("{round}: the message was there after {:?}", began.elapsed());
        assert!(read.is_some(), "the first message never arrived");
        took.push(began.elapsed());
    }
    ann.close().await;
    seed.close_last().await;
    assert!(
        took.iter().all(|took| *took < AT_ONCE),
        "too late: {took:?}"
    );
}
