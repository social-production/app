//! Nobody can have somebody else's record refused (ADR 0194). A signature covers what somebody wrote,
//! not how it is sent on, so what a sender got wrong must never count against the writer.

use std::time::{Duration, Instant};

use holochain::conductor::ConductorHandle;
use holochain::prelude::*;
use holochain::sweettest::SweetConductorBatch;
use holochain_keystore::WarrantOpExt;

use crate::common::assets::BodyView;
use crate::common::forger::Forger;
use crate::directory::{body, named, People, HOLDING};

const BODY: u8 = 0;
/// Longer than a node takes to judge what it was sent.
const JUDGED: Duration = Duration::from_secs(5);

/// Hand `op` to a node, as anybody in the network can.
async fn send(to: &ConductorHandle, dna: &DnaHash, op: DhtOp) {
    let sent = to.get_spaces().handle_publish(dna, vec![(op, false)]).await;
    println!("HONEST | taken in: {}", sent.is_ok());
}

/// The record at `hash` as `kind` of operation, without its entry.
async fn without_entry(who: &Forger, hash: &ActionHash, kind: ChainOpType) -> DhtOp {
    let store = who.host.dht_store.as_read();
    let record = store.retrieve_record(hash, None).await.expect("read");
    let record = record.expect("the record");
    let signed = SignedAction::new(record.action().clone(), record.signature().clone());
    ChainOp::from_type(kind, signed, OpEntry::Hidden).into()
}

async fn finds(p: &People, who: usize, id: &ActionHash) -> bool {
    let found: Option<BodyView> = p.call(who, "holding", "get_holding", id.clone()).await;
    found.is_some()
}

/// Ann takes the name Anna, an ordinary write: Ben must see it, and what she wrote before.
async fn reaches_ben(p: &People, written: &ActionHash) {
    let _: ActionHash = p.call(0, "identity", "set_profile", named("Anna")).await;
    let started = Instant::now();
    while p.name(1, 0).await.as_deref() != Some("Anna") || !finds(p, 1, written).await {
        assert!(
            started.elapsed() < Duration::from_mins(1),
            "refused: {}, and an honest record is hidden; Ann's name: {:?}",
            p.forger(1, HOLDING).await.refused(written).await,
            p.name(1, 0).await
        );
        tokio::time::sleep(Duration::from_secs(1)).await;
    }
}

async fn settle(p: &People) {
    let cells = &p.cells;
    let settled = holochain::sweettest::await_consistency(cells).await;
    settled.expect("everybody has everything");
}

#[tokio::test(flavor = "multi_thread")]
async fn a_record_sent_on_without_its_entry_is_not_refused() {
    let p = People::new(SweetConductorBatch::standard(2).await).await;
    settle(&p).await;
    // Written past the conductor, so it isn't sent out until the next ordinary write.
    let ann = p.forger(0, HOLDING).await;
    let written = ann.entry(BODY, body()).await;
    let early = without_entry(&ann, &written, ChainOpType::CreateRecord).await;
    let dna = p.cells[1].dna_hash().clone();
    send(&p.conductors[1].raw_handle(), &dna, early).await;
    tokio::time::sleep(JUDGED).await;

    reaches_ben(&p, &written).await;
    assert!(!p.forger(1, HOLDING).await.refused(&written).await);
    crate::common::shut_down(p.conductors).await;
}

/// What somebody made up about `action`: that validators refused the op of `kind`.
async fn made_up(
    p: &People,
    by: usize,
    action: (ActionHash, Signature),
    kind: ChainOpType,
) -> DhtOp {
    let proof = WarrantProof::ChainIntegrity(ChainIntegrityWarrant::InvalidChainOp {
        action_author: p.agent(0),
        action,
        chain_op_type: kind,
        reason: "made up".into(),
    });
    let warrant = Warrant::new(proof, p.agent(by), Timestamp::now(), p.agent(0));
    let keystore = p.conductors[by].raw_handle().keystore().clone();
    let warrant = WarrantOp::sign(&keystore, warrant).await.expect("signed");
    (*warrant).clone().into()
}

#[tokio::test(flavor = "multi_thread")]
async fn a_record_sent_on_as_something_else_stops_nobody() {
    let p = People::new(SweetConductorBatch::standard(3).await).await;
    let ann = p.forger(0, HOLDING).await;
    let written: ActionHash = p.call(0, "holding", "apply_holding", body()).await;
    settle(&p).await;
    let (ben, dna) = (p.conductors[1].raw_handle(), p.cells[1].dna_hash());
    let kind = ChainOpType::DeleteLink;
    let other = without_entry(&ann, &written, kind).await;
    let DhtOp::ChainOp(op) = &other else {
        unreachable!()
    };
    let action = (written.clone(), op.signed_action().signature().clone());
    send(&ben, dna, made_up(&p, 2, action, kind).await).await;
    tokio::time::sleep(JUDGED).await;
    send(&ben, dna, other).await;
    tokio::time::sleep(JUDGED).await;

    reaches_ben(&p, &written).await;
    crate::common::shut_down(p.conductors).await;
}
