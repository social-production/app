//! A seed is always waiting for something: a record whose author closed the app before the one
//! ahead of it was sent. Everybody else's news is judged meanwhile (ADR 0215).

use std::future::Future;
use std::time::{Duration, Instant};

use holochain::prelude::{ActionData, ChainOp, DhtOp, ExternIO};
use kitsune2_api::{DhtArc, IncomingOp, MetaOp, Timestamp};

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

/// Everything `gone` published in the inbox network since `half`.
async fn written_since(gone: &Device, half: Timestamp) -> Vec<MetaOp> {
    let theirs = gone.conductors[0].holochain_p2p().clone();
    let theirs = theirs.test_kitsune();
    let theirs = theirs.space_if_exists(gone.inbox.dna_hash().to_k2_space());
    let store = theirs.await.expect("their network").op_store().clone();
    for _ in 0..60 {
        let found = store.retrieve_op_ids_bounded(DhtArc::FULL, half, u32::MAX);
        let later = found.await.expect("their later ops").0;
        if !later.is_empty() {
            return store.retrieve_ops(later).await.expect("their ops");
        }
        tokio::time::sleep(Duration::from_millis(500)).await;
    }
    panic!("nothing was written");
}

/// `seed` gets these, as if they were sent just before their author closed the app.
async fn arrives(seed: &Device, ops: Vec<MetaOp>) {
    let here = seed.conductors[0].holochain_p2p().clone();
    let here = here.test_kitsune();
    let here = here.space_if_exists(seed.inbox.dna_hash().to_k2_space());
    let store = here.await.expect("the seed's network").op_store().clone();
    let incoming = ops.into_iter().map(|op| IncomingOp {
        op_id: op.op_id,
        op_data: op.op_data,
        metadata: None,
    });
    let stored = store.process_incoming_ops(incoming.collect()).await;
    stored.expect("the half that came");
}

/// A seed and somebody who starts three chats with it; then `half` comes of what a third person
/// wrote, whom nobody can ask for the rest; then five more chats, each there soon.
async fn news_while_waiting_for<F>(name: &str, phone: bool, half: impl FnOnce(Device) -> F)
where
    F: Future<Output = Vec<MetaOp>>,
{
    let world = World::new(name).await;
    let seed = world.seed().await;
    // A phone keeps nothing for others, so the seed can't ask it for what is missing.
    let ann = if phone {
        world.phone().await
    } else {
        world.desktop().await
    };
    ann.write_profile("Ann").await.expect("profile");
    seed.write_profile("Bob").await.expect("profile");
    tokio::time::sleep(Duration::from_secs(20)).await;
    let mut before = Vec::new();
    for n in 0..3 {
        before.push(invited(&ann, &seed, &format!("before{n}"), n + 1).await);
    }
    println!("nothing missing: invitations were there after {before:?}");

    // The same network, but nobody of the other world.
    let gone = World::new(name).await.desktop().await;
    gone.write_profile("Cat").await.expect("profile");
    let ops = half(gone).await;
    assert!(!ops.is_empty());
    println!(
        "the seed gets {} ops that need something missing",
        ops.len()
    );

    // Two devices that were just closed are still listed: the seed asks them too.
    world.closed_devices(2).await;
    tokio::time::sleep(Duration::from_secs(15)).await;
    arrives(&seed, ops).await;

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

#[tokio::test(flavor = "multi_thread")]
async fn news_while_the_seed_waits_for_a_missing_piece() {
    news_while_waiting_for("pieces", false, |gone| async move {
        let name = chat::seed_of(&gone.person);
        chat::start(&gone, &format!("{name}one"), &gone.person).await;
        let half = Timestamp::now();
        chat::start(&gone, &format!("{name}two"), &gone.person).await;
        let ops = written_since(&gone, half).await;
        gone.close().await;
        ops
    })
    .await;
}

#[derive(serde::Serialize, Debug)]
struct Keep {
    kind: String,
    scope: Vec<u8>,
    value: Option<Vec<u8>>,
}

/// A note that was taken back: the record of that comes, and what it takes back never does. It
/// passes the first check, which only the second one's question "of which zome?" can't answer.
#[tokio::test(flavor = "multi_thread")]
async fn news_while_the_seed_waits_for_what_was_deleted() {
    news_while_waiting_for("deleted", true, |gone| async move {
        let half = Timestamp::now();
        for n in 0..3 {
            for value in [Some(vec![n]), None] {
                let note = Keep {
                    kind: "test".into(),
                    scope: vec![n],
                    value,
                };
                let kept: Result<(), _> = gone.try_call(&gone.inbox, "health", "keep", note).await;
                kept.expect("keep");
            }
        }
        tokio::time::sleep(Duration::from_secs(5)).await;
        let mut ops = written_since(&gone, half).await;
        ops.retain(|op| {
            let op: DhtOp = ExternIO(op.op_data.to_vec()).decode().expect("an op");
            matches!(op, DhtOp::ChainOp(op) if matches!(&*op, ChainOp::CreateRecord(..))
                && matches!(op.signed_action().data().data, ActionData::DeleteLink(_)))
        });
        assert_eq!(ops.len(), 3);
        gone.close().await;
        ops
    })
    .await;
}
