//! Social Production patch (ADR 0187): opening over an [`OpeningStore`] gives the same model of
//! what is held as opening over the store itself, in fewer reads.

use super::op_store::{incoming_op, set_all_integrated, setup_test, test_dht_op};
use holochain_p2p::OpeningStore;
use holochain_timestamp::Timestamp;
use kitsune2_api::{DhtArc, DynOpStore, OpStore, Timestamp as Time};
use kitsune2_dht::{ArcSet, Dht, DhtApi, SECTOR_SIZE};
use std::sync::Arc;
use std::time::Instant;

/// As the conductor sets it: an operation is where the thing it is about is.
fn locate() {
    kitsune2_api::OpId::set_loc_callback(|bytes| {
        u32::from_le_bytes(bytes[32..36].try_into().unwrap())
    });
}

const DAY: i64 = 24 * 60 * 60 * 1_000_000;

fn number(name: &str, default: i64) -> i64 {
    std::env::var(name).map_or(default, |v| v.parse().unwrap())
}

#[tokio::test(flavor = "multi_thread")]
async fn opens_the_same_as_the_store_itself() {
    locate();
    let (store, op_store) = setup_test().await;
    let (ops, days) = (number("OPS", 400), number("DAYS", 20));
    let now = Timestamp::now().as_micros();
    let held: Vec<_> = (0..ops)
        .map(|i| test_dht_op(Timestamp::from_micros(now - (i + 1) * days * DAY / ops)))
        .collect();
    for some in held.chunks(500) {
        op_store
            .process_incoming_ops(some.iter().map(incoming_op).collect())
            .await
            .unwrap();
        let hashes: Vec<_> = some.iter().map(|op| op.to_hash()).collect();
        set_all_integrated(&store, &hashes).await;
    }
    let inner: DynOpStore = Arc::new(op_store);
    let at = Time::now();
    let everything = || ArcSet::new(vec![DhtArc::FULL]).unwrap();

    // The first opening also stores the hashes of old spans, so each way gets one that finds them.
    let opening = Arc::new(OpeningStore::new(inner.clone()));
    let started = Instant::now();
    let first = Dht::try_from_store(at, opening.clone()).await.unwrap();
    println!("{ops} ops, first opening: {:?}", started.elapsed());
    let started = Instant::now();
    let slow = Dht::try_from_store(at, inner.clone()).await.unwrap();
    println!("{ops} ops, over the store itself: {:?}", started.elapsed());
    let opening = Arc::new(OpeningStore::new(inner.clone()));
    let started = Instant::now();
    let quick = Dht::try_from_store(at, opening.clone()).await.unwrap();
    println!("{ops} ops, again: {:?}", started.elapsed());

    let expected = slow.snapshot_minimal(everything()).await.unwrap();
    assert_eq!(
        first.snapshot_minimal(everything()).await.unwrap(),
        expected
    );
    assert_eq!(
        quick.snapshot_minimal(everything()).await.unwrap(),
        expected
    );

    // Open: from now on it answers as the store does, also for one sector.
    opening.opened().await;
    let sector = DhtArc::Arc(0, SECTOR_SIZE - 1);
    assert_eq!(
        opening.earliest_timestamp_in_arc(sector).await.unwrap(),
        inner.earliest_timestamp_in_arc(sector).await.unwrap()
    );
}

/// The very first opening of a store by either way stores the same hashes of old spans.
#[tokio::test(flavor = "multi_thread")]
async fn stores_the_same_hashes_of_old_spans() {
    locate();
    let now = Timestamp::now().as_micros();
    let held: Vec<_> = (0..100)
        .map(|i| test_dht_op(Timestamp::from_micros(now - i * DAY / 4)))
        .collect();
    let mut stored = Vec::new();
    for quick in [false, true] {
        let (store, op_store) = setup_test().await;
        op_store
            .process_incoming_ops(held.iter().map(incoming_op).collect())
            .await
            .unwrap();
        let hashes: Vec<_> = held.iter().map(|op| op.to_hash()).collect();
        set_all_integrated(&store, &hashes).await;
        let inner: DynOpStore = Arc::new(op_store);
        let used: DynOpStore = if quick {
            Arc::new(OpeningStore::new(inner.clone()))
        } else {
            inner.clone()
        };
        Dht::try_from_store(Time::from_micros(now), used)
            .await
            .unwrap();
        let mut slices = Vec::new();
        for i in 0..512_u32 {
            let end = if i == 511 {
                u32::MAX
            } else {
                (i + 1) * SECTOR_SIZE - 1
            };
            let sector = DhtArc::Arc(i * SECTOR_SIZE, end);
            slices.push(inner.retrieve_slice_hashes(sector).await.unwrap());
        }
        assert!(slices.iter().any(|s| !s.is_empty()));
        stored.push(slices);
    }
    assert_eq!(stored[0], stored[1]);
}
