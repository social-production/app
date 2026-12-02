//! ADR 0131: a person's own records move into a new network (a reset), with the hashes that
//! point at other records swapped, including records other people moved.
//!
//! The "new network" here is the same DNA with another network seed: it has a new DNA hash
//! and so new action hashes, which is what a reset does. A changed integrity zome also brings
//! time rules that reject replayed history; those need the launch integrity (ADR 0131
//! amendment), so this checks only the moving.

use holochain::prelude::*;
use holochain::sweettest::{await_consistency, SweetAgents, SweetCell, SweetConductorBatch};
use identity_integrity::{Feedback, FeedbackKind};
use serde::{Deserialize, Serialize};

mod common;

#[derive(Serialize, Debug)]
struct ExportPage {
    from: u32,
    limit: u32,
}

#[derive(Deserialize, Debug)]
struct Export {
    zomes: Vec<String>,
    records: Vec<Record>,
    next: Option<u32>,
}

#[derive(Serialize, Debug)]
struct ImportBatch {
    zomes: Vec<String>,
    records: Vec<Record>,
    known: Vec<(Vec<u8>, Vec<u8>)>,
}

#[derive(Deserialize, Debug)]
struct ImportReport {
    moved: Vec<(ActionHash, ActionHash)>,
    waiting: Vec<ActionHash>,
}

#[derive(Deserialize, Debug)]
struct FeedbackView {
    id: ActionHash,
    title: String,
}

#[derive(Serialize, Debug)]
struct NewComment {
    feedback: ActionHash,
    body: String,
    reply_to: Option<ActionHash>,
}

#[derive(Deserialize, Debug)]
struct CommentView {
    body: String,
}

/// Every record on `cell`'s chain, a page at a time.
async fn export(conductors: &SweetConductorBatch, i: usize, cell: &SweetCell) -> Export {
    let mut page: Export = conductors[i]
        .call(
            &cell.zome("migrate"),
            "export_own",
            ExportPage { from: 0, limit: 3 },
        )
        .await;
    while let Some(from) = page.next {
        let more: Export = conductors[i]
            .call(
                &cell.zome("migrate"),
                "export_own",
                ExportPage { from, limit: 3 },
            )
            .await;
        page.records.extend(more.records);
        page.next = more.next;
    }
    page
}

async fn import(
    conductors: &SweetConductorBatch,
    i: usize,
    cell: &SweetCell,
    old: &Export,
    records: Vec<Record>,
    dnas: &(DnaHash, DnaHash),
) -> ImportReport {
    let batch = ImportBatch {
        zomes: old.zomes.clone(),
        records,
        known: vec![(dnas.0.get_raw_39().to_vec(), dnas.1.get_raw_39().to_vec())],
    };
    conductors[i]
        .call(&cell.zome("migrate"), "import_own", batch)
        .await
}

/// Two founders on an old and a new directory network; returns (old cells, new cells).
async fn two_networks(conductors: &mut SweetConductorBatch) -> (Vec<SweetCell>, Vec<SweetCell>) {
    let agents = vec![
        SweetAgents::one(conductors[0].keystore()).await,
        SweetAgents::one(conductors[1].keystore()).await,
    ];
    let old = common::directory_with_founders(&agents).await;
    let new = common::directory_with_founders_on(&agents, Some("after the reset")).await;
    let (mut before, mut after) = (Vec::new(), Vec::new());
    for (i, agent) in agents.into_iter().enumerate() {
        let app = conductors[i]
            .setup_app_for_agent("old", agent.clone(), std::slice::from_ref(&old))
            .await
            .expect("old app");
        before.push(app.into_cells().remove(0));
        let app = conductors[i]
            .setup_app_for_agent("new", agent, std::slice::from_ref(&new))
            .await
            .expect("new app");
        after.push(app.into_cells().remove(0));
    }
    conductors.exchange_peer_info().await;
    (before, after)
}

/// Before: Ann reports a bug and posts a heartbeat; Bob comments on Ann's bug.
async fn before(conductors: &SweetConductorBatch, old: &[SweetCell]) -> ActionHash {
    let bug: FeedbackView = conductors[0]
        .call(
            &old[0].zome("identity"),
            "create_feedback",
            Feedback {
                kind: FeedbackKind::Bug,
                title: "Links".into(),
                description: "Long links run off the chat bubble.".into(),
            },
        )
        .await;
    let _: ActionHash = conductors[0]
        .call(
            &old[0].zome("health"),
            "post_heartbeat",
            "before the reset".to_string(),
        )
        .await;
    await_consistency(old).await.expect("consistency");
    let _: CommentView = conductors[1]
        .call(
            &old[1].zome("identity"),
            "add_feedback_comment",
            NewComment {
                feedback: bug.id.clone(),
                body: "Same on Android.".into(),
                reply_to: None,
            },
        )
        .await;
    bug.id
}

/// After: both see the bug, Bob's comment on it, and Ann's heartbeat, on the new network.
async fn after(conductors: &SweetConductorBatch, new: &[SweetCell], bug: &ActionHash) {
    let listed: Vec<FeedbackView> = conductors[1]
        .call(&new[1].zome("identity"), "list_feedback", ())
        .await;
    let listed: Vec<_> = listed.iter().map(|f| (&f.id, f.title.as_str())).collect();
    assert_eq!(listed, [(bug, "Links")]);
    let comments: Vec<CommentView> = conductors[0]
        .call(
            &new[0].zome("identity"),
            "list_feedback_comments",
            bug.clone(),
        )
        .await;
    let bodies: Vec<_> = comments.iter().map(|c| c.body.as_str()).collect();
    assert_eq!(bodies, ["Same on Android."]);
    let beats: Vec<ActionHash> = conductors[1]
        .call(&new[1].zome("health"), "list_heartbeats", ())
        .await;
    assert_eq!(
        beats.len(),
        1,
        "Ann's heartbeat and its anchor link came across"
    );
}

#[tokio::test(flavor = "multi_thread")]
async fn own_records_move_and_references_follow_their_author() {
    let mut conductors = SweetConductorBatch::standard(2).await;
    let (old, new) = two_networks(&mut conductors).await;
    let dnas = (old[0].dna_hash().clone(), new[0].dna_hash().clone());
    let bug = before(&conductors, &old).await;

    // Bob moves first: his comment points at Ann's bug, which hasn't moved, so it waits.
    let bob_old = export(&conductors, 1, &old[1]).await;
    let all = bob_old.records.clone();
    let bob = import(&conductors, 1, &new[1], &bob_old, all, &dnas).await;
    assert!(!bob.waiting.is_empty(), "the comment waits for Ann's bug");

    // Ann moves: her bug and heartbeat come across, and her old hashes point at the new ones.
    let ann_old = export(&conductors, 0, &old[0]).await;
    let all = ann_old.records.clone();
    let ann = import(&conductors, 0, &new[0], &ann_old, all, &dnas).await;
    assert!(ann.waiting.is_empty(), "Ann's wait: {:?}", ann.waiting);
    let (_, new_bug) = ann
        .moved
        .iter()
        .find(|(o, _)| *o == bug)
        .expect("the bug moved");
    assert_ne!(*new_bug, bug, "a new network gives new hashes");
    await_consistency(&new).await.expect("consistency");
    let resolved: Vec<Option<ActionHash>> = conductors[1]
        .call(&new[1].zome("migrate"), "resolve", vec![bug.clone()])
        .await;
    assert_eq!(resolved, vec![Some(new_bug.clone())], "Bob finds the bug");

    // Bob's next start: only what waited is sent again, and now it moves.
    let again: Vec<Record> = bob_old
        .records
        .iter()
        .filter(|r| bob.waiting.contains(r.action_address()))
        .cloned()
        .collect();
    let bob = import(&conductors, 1, &new[1], &bob_old, again, &dnas).await;
    assert!(bob.waiting.is_empty(), "Bob's wait: {:?}", bob.waiting);
    assert!(!bob.moved.is_empty());
    await_consistency(&new).await.expect("consistency");

    after(&conductors, &new, new_bug).await;
    common::shut_down(conductors).await;
}
