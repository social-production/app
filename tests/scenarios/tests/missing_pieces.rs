//! A seed is always waiting for something: a record whose author closed the app before the one
//! ahead of it was sent. Everybody else's news is judged meanwhile (ADR 0215).

use std::time::{Duration, Instant};

use kitsune2_api::{DhtArc, IncomingOp, Timestamp};

mod common;

use common::chat;
use common::phones::{Device, World};
use common::waiting::until;

const SOON: Duration = Duration::from_mins(4);

/// `from` starts a chat with `to`, whose inbox then holds `count`: how long that took to show.
async fn invited(from: &Device, to: &Device, name: &str, count: usize) -> Duration {
    let name = format!("{}{name}", chat::seed_of(&from.person));
    chat::start(from, &name, &to.person).await;
    let began = Instant::now();
    let seen = until(SOON, || async {
        let inbox = to.try_call(&to.inbox, "messages", "inbox", ()).await;
        inbox.map(|all: Vec<serde::de::IgnoredAny>| all.len() == count)
    });
    assert!(seen.await.is_some(), "the invitation never came");
    began.elapsed()
}

#[tokio::test(flavor = "multi_thread")]
async fn news_while_the_seed_waits_for_a_missing_piece() {
    let world = World::new("pieces").await;
    let seed = world.seed().await;
    let ann = world.desktop().await;
    ann.write_profile("Ann").await.expect("profile");
    seed.write_profile("Bob").await.expect("profile");
    tokio::time::sleep(Duration::from_secs(20)).await;
    let mut before = Vec::new();
    for n in 0..3 {
        before.push(invited(&ann, &seed, &format!("before{n}"), n + 1).await);
    }
    println!("nothing missing: invitations were there after {before:?}");

    // The same network, but nobody of the other world: somebody who wrote two things there.
    let elsewhere = World::new("pieces").await;
    let gone = elsewhere.desktop().await;
    gone.write_profile("Cat").await.expect("profile");
    let name = chat::seed_of(&gone.person);
    chat::start(&gone, &format!("{name}one"), &gone.person).await;
    let half = Timestamp::now();
    chat::start(&gone, &format!("{name}two"), &gone.person).await;
    let dna = gone.inbox.dna_hash().to_k2_space();
    let theirs = gone.conductors[0].holochain_p2p().clone();
    let theirs = theirs.test_kitsune().space_if_exists(dna.clone()).await;
    let theirs = theirs.expect("their network");
    let store = theirs.op_store();
    let mut later = Vec::new();
    for _ in 0..60 {
        let found = store.retrieve_op_ids_bounded(DhtArc::FULL, half, u32::MAX);
        later = found.await.expect("their later ops").0;
        if !later.is_empty() {
            break;
        }
        tokio::time::sleep(Duration::from_millis(500)).await;
    }
    let ops = store.retrieve_ops(later).await.expect("their ops");
    assert!(!ops.is_empty());
    println!("the seed gets {} ops whose beginning is missing", ops.len());
    gone.close().await;

    // Two devices that were just closed are still listed: the seed asks them too.
    world.closed_devices(2).await;
    tokio::time::sleep(Duration::from_secs(15)).await;
    let at_seed = seed.conductors[0].holochain_p2p().clone();
    let at_seed = at_seed.test_kitsune().space_if_exists(dna).await;
    let incoming = ops.into_iter().map(|op| IncomingOp {
        op_id: op.op_id,
        op_data: op.op_data,
        metadata: None,
    });
    let stored = at_seed.expect("the seed's network").op_store().clone();
    let stored = stored.process_incoming_ops(incoming.collect()).await;
    stored.expect("the half that came");

    let mut took = Vec::new();
    for n in 0..5 {
        tokio::time::sleep(Duration::from_secs(3)).await;
        took.push(invited(&ann, &seed, &format!("after{n}"), n + 4).await);
    }
    println!("while something is missing: {took:?}");
    ann.close().await;
    seed.close_last().await;
    let slowest = took.iter().max().expect("five");
    assert!(*slowest < Duration::from_secs(5), "it waited: {took:?}");
}
