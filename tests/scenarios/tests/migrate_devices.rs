//! A reset with several devices (ADR 0131, 0175): a device joins the new network with the pass it
//! had, an always-on node finds what a person wrote through their devices, and what moved is still
//! theirs (ADR 0188).

use archive::{carry_cell, joined_with, migrate_cell, Moving};
use holochain::prelude::*;
use holochain::sweettest::{await_consistency, SweetAgents, SweetCell, SweetConductorBatch};
use identity_integrity::{Feedback, FeedbackKind};
use serde::Deserialize;

mod common;

use common::devices::{install, proof, step};
use common::migrate::{export, AsAgent, ImportBatch, ImportReport};

#[derive(Deserialize, Debug)]
struct FeedbackView {
    author: AgentPubKey,
}

/// Ann's phone, with her pass, and a node without one, each on an old and a new directory.
struct Reset {
    conductors: SweetConductorBatch,
    ann: AgentPubKey,
    proof: MembraneProof,
    /// The phone's cells, then the node's.
    old: Vec<SweetCell>,
    new: Vec<SweetCell>,
}

impl Reset {
    async fn new() -> Self {
        let conductors = SweetConductorBatch::standard(2).await;
        let ann = SweetAgents::one(conductors[0].keystore()).await;
        let phone = SweetAgents::one(conductors[0].keystore()).await;
        let node = SweetAgents::one(conductors[1].keystore()).await;
        let founders = [ann.clone()];
        let dnas = [
            (
                "old".to_string(),
                common::directory_with_founders(&founders).await,
            ),
            (
                "new".to_string(),
                common::directory_with_founders_on(&founders, Some("after the reset")).await,
            ),
        ];
        let proof = proof(&ann, vec![step(&conductors, 0, &ann, &ann, &phone).await]);
        let (mut old, mut new) = (Vec::new(), Vec::new());
        for (c, agent, pass) in [(0, &phone, Some(proof.clone())), (1, &node, None)] {
            let mut cells = install(&conductors, c, agent, &dnas, pass)
                .await
                .expect("installed");
            new.push(cells.pop().expect("new"));
            old.push(cells.pop().expect("old"));
        }
        conductors.exchange_peer_info().await;
        Self {
            conductors,
            ann,
            proof,
            old,
            new,
        }
    }

    /// Ann's phone reports a bug, which cites her pass, and posts a heartbeat, which doesn't.
    async fn before(&self) {
        let bug = Feedback {
            pass: None,
            kind: FeedbackKind::Bug,
            title: "Links".into(),
            description: "Long links run off the chat bubble.".into(),
        };
        let _: serde::de::IgnoredAny = self.conductors[0]
            .call(&self.old[0].zome("identity"), "create_feedback", bug)
            .await;
        let note = "before the reset".to_string();
        let _: ActionHash = self.conductors[0]
            .call(&self.old[0].zome("health"), "post_heartbeat", note)
            .await;
        await_consistency(&self.old).await.expect("consistency");
    }

    fn calls(&self, i: usize) -> AsAgent {
        AsAgent {
            handle: self.conductors[i].raw_handle(),
            agent: self.old[i].agent_pubkey().clone(),
        }
    }

    async fn authors(&self) -> Vec<AgentPubKey> {
        let listed: Vec<FeedbackView> = self.conductors[0]
            .call(&self.new[0].zome("identity"), "list_feedback", ())
            .await;
        listed.into_iter().map(|f| f.author).collect()
    }
}

#[tokio::test(flavor = "multi_thread")]
async fn a_device_joins_with_its_pass_and_everything_moves() {
    let reset = Reset::new().await;
    reset.before().await;
    let calls = reset.calls(0);
    let (from, to) = (reset.old[0].cell_id(), reset.new[0].cell_id());
    let carried = joined_with(&calls, from).await.expect("its start");
    assert_eq!(carried, Some(reset.proof.clone()), "the pass to join with");
    let none = joined_with(&reset.calls(1), reset.old[1].cell_id()).await;
    assert_eq!(none.expect("its start"), None);

    let moved = Box::pin(migrate_cell(
        &calls,
        from,
        &calls,
        to,
        &mut Moving::default(),
    ))
    .await
    .expect("move");
    println!("{moved:?}");
    assert!(moved.moved >= 2, "the heartbeat and its link: {moved:?}");
    assert!(moved.finished(), "what cites her pass too: {moved:?}");
    assert_eq!(reset.authors().await, std::slice::from_ref(&reset.ann));
    common::shut_down(reset.conductors).await;
}

#[tokio::test(flavor = "multi_thread")]
async fn a_node_finds_what_a_person_wrote_through_their_devices() {
    let reset = Reset::new().await;
    reset.before().await;
    let calls = reset.calls(1);
    let (from, to) = (reset.old[1].cell_id(), reset.new[1].cell_id());
    // The directory lists people, and Ann's own key never wrote anything.
    let start = [reset.ann.clone()];
    let carried = Box::pin(carry_cell(
        &calls,
        from,
        &calls,
        to,
        &start,
        &mut Moving::default(),
    ))
    .await
    .expect("carry");
    println!("{carried:?}");
    assert!(carried.moved >= 2, "her phone's heartbeat: {carried:?}");
    assert!(carried.finished(), "{carried:?}");
    await_consistency(&reset.new).await.expect("consistency");
    let authors = reset.authors().await;
    assert_eq!(
        authors,
        std::slice::from_ref(&reset.ann),
        "hers, not the node's"
    );
    common::shut_down(reset.conductors).await;
}

/// What moving a device's records needs besides the pass: the start of its old chain, which says who
/// it acts for. Nobody on the new network checked that.
#[tokio::test(flavor = "multi_thread")]
async fn a_moved_record_is_still_its_persons() {
    let reset = Reset::new().await;
    reset.before().await;
    let old = export(&reset.conductors, 0, &reset.old[0]).await;
    let to = &reset.new[0];
    let without = ImportBatch {
        zomes: old.zomes.clone(),
        records: old.records.clone(),
        start: None,
        known: Vec::new(),
    };
    let done: ImportReport = reset.conductors[0]
        .call(&to.zome("migrate"), "import_own", without)
        .await;
    assert!(!done.waiting.is_empty(), "nobody can tell whose: {done:?}");
    assert!(reset.authors().await.is_empty());
    let waited = old
        .records
        .iter()
        .filter(|r| done.waiting.contains(r.action_address()));
    let batch = ImportBatch {
        zomes: old.zomes,
        records: waited.cloned().collect(),
        start: old.start,
        known: Vec::new(),
    };
    let done: ImportReport = reset.conductors[0]
        .call(&to.zome("migrate"), "import_own", batch)
        .await;
    println!("{done:?}");
    assert_eq!(reset.authors().await, std::slice::from_ref(&reset.ann));
    common::shut_down(reset.conductors).await;
}
