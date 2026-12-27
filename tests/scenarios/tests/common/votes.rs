//! Voting on news for a project, for the scenarios about changed votes (ADR 0191).

use std::time::{Duration, Instant};

use holochain::prelude::*;
use serde::{Deserialize, Serialize};

use super::net::Net;

/// Mirrors `project_integrity::ProposalKind::Update` (tests can't link two integrity crates).
#[derive(Serialize, Debug, Clone)]
pub enum News {
    Update { body: String },
}

pub fn news(body: &str) -> News {
    News::Update { body: body.into() }
}

#[derive(Serialize, Debug)]
pub struct VoteInput<'a> {
    pub proposal: ActionHash,
    pub choice: &'a str,
}

/// What everybody sees of a decision.
#[derive(Deserialize, Debug, Clone, PartialEq, Eq)]
pub struct Seen {
    pub id: ActionHash,
    pub yes: u32,
    pub no: u32,
    pub neutral: u32,
    pub status: String,
    pub closed_at: Option<Timestamp>,
}

impl Seen {
    pub fn is(&self) -> (u32, u32, &str) {
        (self.yes, self.no, &self.status)
    }
}

#[derive(Deserialize, Debug)]
struct Mine {
    id: ActionHash,
    my_vote: Option<String>,
}

pub async fn propose(net: &Net, i: usize, body: &str) -> ActionHash {
    net.call(i, "governance", "propose", news(body)).await
}

pub async fn try_vote(
    net: &Net,
    i: usize,
    proposal: &ActionHash,
    choice: &str,
) -> Result<ActionHash, String> {
    let input = VoteInput {
        proposal: proposal.clone(),
        choice,
    };
    net.try_call(i, "governance", "vote", input).await
}

pub async fn vote(net: &Net, i: usize, proposal: &ActionHash, choice: &str) -> ActionHash {
    try_vote(net, i, proposal, choice).await.expect("vote")
}

pub async fn seen(net: &Net, i: usize, id: &ActionHash) -> Seen {
    let all: Vec<Seen> = net.call(i, "governance", "list_proposals", ()).await;
    all.into_iter().find(|p| &p.id == id).expect("listed")
}

pub async fn my_vote(net: &Net, i: usize, id: &ActionHash) -> Option<String> {
    let all: Vec<Mine> = net.call(i, "governance", "list_proposals", ()).await;
    all.into_iter()
        .find(|p| &p.id == id)
        .expect("listed")
        .my_vote
}

/// Any member's app closes a decision its votes have settled.
pub async fn close(net: &Net, i: usize, id: &ActionHash) {
    let _: Option<ActionHash> = net.call(i, "governance", "close_proposal", id).await;
}

/// Wait until every agent in `who` sees the same of `id`, and it fits; that is what comes back.
pub async fn agreed(
    net: &Net,
    who: &[usize],
    id: &ActionHash,
    fits: impl Fn(&Seen) -> bool,
) -> Seen {
    let started = Instant::now();
    loop {
        let mut all = Vec::new();
        for &i in who {
            all.push(seen(net, i, id).await);
        }
        if fits(&all[0]) && all.iter().all(|s| s == &all[0]) {
            return all.remove(0);
        }
        assert!(
            started.elapsed() < Duration::from_mins(1),
            "no agreement: {all:?}"
        );
        tokio::time::sleep(Duration::from_millis(500)).await;
    }
}
