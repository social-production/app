//! Two networks, before and after a reset, for the migration scenarios (ADR 0131).

use holochain::prelude::*;
use holochain::sweettest::{await_consistency, SweetAgents, SweetCell, SweetConductorBatch};
use identity_integrity::{Feedback, FeedbackKind};
use serde::{Deserialize, Serialize};

#[derive(Serialize, Debug)]
pub struct ExportPage {
    pub from: u32,
    pub limit: u32,
}

#[derive(Deserialize, Debug)]
pub struct Export {
    pub zomes: Vec<String>,
    pub records: Vec<Record>,
    pub start: Option<migrate_proof::Start>,
    pub next: Option<u32>,
}

#[derive(Serialize, Debug)]
pub struct ImportBatch {
    pub zomes: Vec<String>,
    pub records: Vec<Record>,
    pub start: Option<migrate_proof::Start>,
    pub known: Vec<(ActionHash, ActionHash)>,
}

#[derive(Deserialize, Debug)]
pub struct ImportReport {
    pub moved: Vec<(ActionHash, ActionHash)>,
    pub waiting: Vec<ActionHash>,
}

#[derive(Deserialize, Debug)]
pub struct FeedbackView {
    pub id: ActionHash,
    pub title: String,
}

#[derive(Serialize, Debug)]
pub struct NewComment {
    pub feedback: ActionHash,
    pub body: String,
    pub reply_to: Option<ActionHash>,
}

#[derive(Deserialize, Debug)]
pub struct CommentView {
    pub body: String,
}

/// Every record on `cell`'s chain, a page at a time.
pub async fn export(conductors: &SweetConductorBatch, i: usize, cell: &SweetCell) -> Export {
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

pub async fn import(
    conductors: &SweetConductorBatch,
    i: usize,
    cell: &SweetCell,
    old: &Export,
    records: Vec<Record>,
) -> ImportReport {
    let batch = ImportBatch {
        zomes: old.zomes.clone(),
        records,
        start: old.start.clone(),
        known: Vec::new(),
    };
    conductors[i]
        .call(&cell.zome("migrate"), "import_own", batch)
        .await
}

/// Two founders on an old and a new directory network; returns (old cells, new cells).
pub async fn two_networks(
    conductors: &mut SweetConductorBatch,
) -> (Vec<SweetCell>, Vec<SweetCell>) {
    let agents = vec![
        SweetAgents::one(conductors[0].keystore()).await,
        SweetAgents::one(conductors[1].keystore()).await,
    ];
    let old = super::directory_with_founders(&agents).await;
    let new = super::directory_with_founders_on(&agents, Some("after the reset")).await;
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
pub async fn before(conductors: &SweetConductorBatch, old: &[SweetCell]) -> ActionHash {
    let bug: FeedbackView = conductors[0]
        .call(
            &old[0].zome("identity"),
            "create_feedback",
            Feedback {
                pass: None,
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
pub async fn after(conductors: &SweetConductorBatch, new: &[SweetCell], bug: &ActionHash) {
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

/// Zome calls as a cell's own agent, as the seed and the desktop make them (`archive::Calls`).
pub struct AsAgent {
    pub handle: holochain::conductor::ConductorHandle,
    pub agent: AgentPubKey,
}

impl archive::Calls for AsAgent {
    async fn call<I, O>(
        &self,
        cell: &CellId,
        zome: &str,
        func: &str,
        payload: I,
    ) -> anyhow::Result<O>
    where
        I: Serialize + std::fmt::Debug + Send,
        O: serde::de::DeserializeOwned + std::fmt::Debug + Send,
    {
        self.handle
            .easy_call_zome(&self.agent, None, cell.clone(), zome, func, payload)
            .await
            .map_err(|e| anyhow::anyhow!("{zome}/{func}: {e:?}"))
    }
}
