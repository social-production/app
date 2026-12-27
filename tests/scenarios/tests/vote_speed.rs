//! How long pages that read decisions take (ADR 0191), to compare two builds of the project DNA.
//! Ignored in CI; run it on purpose, once with each build packed:
//! `cargo test -p scenarios --test vote_speed -- --ignored --nocapture`

use std::time::{Duration, Instant};

use holochain::prelude::*;
use serde::{de::IgnoredAny, Serialize};

mod common;

use common::net::Net;

const PEOPLE: usize = 4;
const DECISIONS: usize = 12;
const ROUNDS: usize = 15;

#[derive(Serialize, Debug, Clone)]
enum ProposalKind {
    Update { body: String },
}

#[derive(Serialize, Debug, Clone)]
struct VoteInput {
    proposal: ActionHash,
    choice: &'static str,
}

/// A third passed, a third turned down, a third still open. Everyone votes on everything before
/// the next person starts: waiting for each vote to arrive takes most of the time.
async fn decide(net: &Net) {
    let mut ids: Vec<ActionHash> = Vec::new();
    for n in 0..DECISIONS {
        let kind = ProposalKind::Update {
            body: format!("News {n}"),
        };
        ids.push(net.call(0, "governance", "propose", kind).await);
    }
    net.settle().await;
    for who in 1..PEOPLE {
        for (n, proposal) in ids.iter().enumerate() {
            let choice = match (n % 3, who) {
                (0, 1 | 2) | (2, 1) => "Yes",
                (1, 1 | 2) => "No",
                _ => continue,
            };
            let vote = VoteInput {
                proposal: proposal.clone(),
                choice,
            };
            let _: ActionHash = net.call(who, "governance", "vote", vote).await;
        }
        net.settle().await;
    }
}

async fn time(net: &Net, zome: &str, func: &str) {
    let mut took: Vec<Duration> = Vec::new();
    for _ in 0..ROUNDS {
        let start = Instant::now();
        let _: IgnoredAny = net.call(0, zome, func, ()).await;
        took.push(start.elapsed());
    }
    took.sort();
    println!(
        "{zome}/{func}: median {:.0} ms, fastest {:.0} ms, slowest {:.0} ms",
        took[ROUNDS / 2].as_secs_f64() * 1e3,
        took[0].as_secs_f64() * 1e3,
        took[ROUNDS - 1].as_secs_f64() * 1e3
    );
}

#[tokio::test(flavor = "multi_thread")]
#[ignore = "a measurement, not a check"]
async fn how_long_decisions_take_to_read() {
    let net = Net::new(PEOPLE, PEOPLE, "vote-speed").await;
    decide(&net).await;
    for _ in 0..2 {
        time(&net, "governance", "list_proposals").await;
        time(&net, "project", "get_project").await;
        time(&net, "governance", "list_plans").await;
    }
    net.shut_down().await;
}
