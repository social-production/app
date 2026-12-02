//! The Network page's numbers (ADR 0132): every node says what it is once an hour (the health
//! zome's `announce_node`), and the index sums the notes it hears with the announced bootstrap
//! servers. Any node holding the directory can answer, so the page needs no seed.

use std::sync::Arc;

use holo_hash::AgentPubKeyB64;
use holochain_types::prelude::*;
use serde::{Deserialize, Serialize};
use tokio::sync::RwLock;

use crate::Calls;

/// Full nodes keep everything until about this many stay online (ADR 0037).
pub const SHARD_AT: usize = 30;
/// The seedless switch-off rule (docs/plans/SEEDLESS.md): desktops online and servers run by
/// different people.
pub const READY_DESKTOPS: usize = 5;
pub const READY_SERVERS: usize = 2;
/// A node heard in at least this many of the last week's 168 hours is always on (owner,
/// 2026-12-02: count the computers that keep the data up, not the ones that come and go).
pub const ALWAYS_ON_HOURS: u32 = 150;
/// Always-on computers keeping everything the network aims for before it needn't lean on a
/// seed (owner, 2026-12-02: "10 or something instead of 3 so its more realistic").
pub const ALWAYS_ON_GOAL: usize = 10;

/// What a node says about itself (the JSON in its `announce_node` note). Unknown fields are
/// ignored and missing ones default, so older and newer apps read each other's notes.
#[derive(Clone, Debug, Default, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", default)]
pub struct NodeNote {
    /// `desktop`, `seed` (a seed or community node), or `phone`.
    pub kind: String,
    /// `light`, `slice` or `everything` (ADR 0037).
    pub storage: String,
    pub version: String,
    /// Bytes of network data this node holds.
    pub held_bytes: u64,
    /// Runs the feed index (ADR 0123).
    pub index: bool,
    /// Runs a bootstrap and relay server for others (ADR 0094).
    pub help: bool,
    /// A seed's hosted (browser) accounts.
    pub hosted: u32,
}

/// One announcement as the health zome lists it.
#[derive(Clone, Debug, Deserialize)]
pub struct Announced {
    pub note: String,
    pub author: AgentPubKey,
    pub at: Timestamp,
    /// Hours of the last week this node was heard in (0 from older apps).
    #[serde(default)]
    pub hours: u32,
}

/// Nodes online now, by kind.
#[derive(Clone, Debug, Default, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct NodeCounts {
    pub everything: usize,
    pub slice: usize,
    pub light: usize,
    pub phones: usize,
    pub seeds: usize,
    pub hosted: u32,
}

/// A bootstrap and relay server people can reach.
#[derive(Clone, Debug, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct Server {
    pub author: String,
    pub note: String,
    pub at: i64,
}

/// What the Network page shows.
#[derive(Clone, Debug, Default, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct NetworkSummary {
    pub updated_at: i64,
    pub nodes: NodeCounts,
    /// Nodes keeping a whole copy (desktops on "everything", seeds).
    pub full_nodes: usize,
    pub shard_at: usize,
    pub sharding: bool,
    /// The largest copy any node holds: the network's data, while every full node keeps it all.
    pub total_bytes: u64,
    /// The fewest copies of a public space: every full node while not sharding.
    pub fewest_copies: usize,
    pub servers: Vec<Server>,
    /// Desktops (any storage) heard from in the last day, for the switch-off rule.
    pub desktops_online: usize,
    pub ready_desktops: usize,
    pub ready_servers: usize,
    pub versions: Vec<String>,
    /// Seeds and community nodes heard nearly every hour of the last week.
    pub always_on_seeds: usize,
    /// Desktops keeping everything, heard nearly every hour of the last week.
    pub always_on_desktops: usize,
    pub always_on_goal: usize,
}

/// The latest summary; `None` until the first round.
#[derive(Clone, Debug, Default)]
pub struct NetworkIndex(Arc<RwLock<Option<NetworkSummary>>>);

impl NetworkIndex {
    pub async fn summary(&self) -> Option<NetworkSummary> {
        self.0.read().await.clone()
    }
}

/// Sum the nodes' notes and the servers into the page's numbers (pure, for tests).
#[must_use]
pub fn summarize(now: i64, nodes: &[Announced], servers: &[Announced]) -> NetworkSummary {
    let mut counts = NodeCounts::default();
    let mut total_bytes = 0;
    let mut versions: Vec<String> = Vec::new();
    let (mut always_on_seeds, mut always_on_desktops) = (0, 0);
    for node in nodes {
        let note: NodeNote = serde_json::from_str(&node.note).unwrap_or_default();
        if node.hours >= ALWAYS_ON_HOURS {
            match (note.kind.as_str(), note.storage.as_str()) {
                ("seed", _) => always_on_seeds += 1,
                ("desktop", "everything") => always_on_desktops += 1,
                _ => {}
            }
        }
        match (note.kind.as_str(), note.storage.as_str()) {
            ("seed", _) => counts.seeds += 1,
            ("phone", _) => counts.phones += 1,
            (_, "everything") => counts.everything += 1,
            (_, "slice") => counts.slice += 1,
            _ => counts.light += 1,
        }
        counts.hosted += note.hosted;
        total_bytes = total_bytes.max(note.held_bytes);
        if !note.version.is_empty() && !versions.contains(&note.version) {
            versions.push(note.version);
        }
    }
    versions.sort();
    let full_nodes = counts.everything + counts.seeds;
    let sharding = full_nodes + counts.slice >= SHARD_AT;
    let mut people: Vec<&AgentPubKey> = Vec::new();
    let servers: Vec<Server> = servers
        .iter()
        .filter(|s| {
            let fresh = !people.contains(&&s.author);
            people.push(&s.author);
            fresh
        })
        .map(|s| Server {
            author: AgentPubKeyB64::from(s.author.clone()).to_string(),
            note: s.note.clone(),
            at: s.at.as_micros(),
        })
        .collect();
    NetworkSummary {
        updated_at: now,
        desktops_online: counts.everything + counts.slice + counts.light,
        nodes: counts,
        full_nodes,
        shard_at: SHARD_AT,
        sharding,
        total_bytes,
        fewest_copies: if sharding { 0 } else { full_nodes },
        servers,
        ready_desktops: READY_DESKTOPS,
        ready_servers: READY_SERVERS,
        versions,
        always_on_seeds,
        always_on_desktops,
        always_on_goal: ALWAYS_ON_GOAL,
    }
}

/// Re-read the nodes and servers into `network`.
pub async fn network_round(
    calls: &impl Calls,
    directory: &CellId,
    network: &NetworkIndex,
) -> anyhow::Result<usize> {
    let nodes: Vec<Announced> = calls.call(directory, "health", "list_nodes", ()).await?;
    let servers: Vec<Announced> = calls
        .call(directory, "health", "list_servers", ())
        .await
        .unwrap_or_default();
    let summary = summarize(Timestamp::now().as_micros(), &nodes, &servers);
    *network.0.write().await = Some(summary);
    Ok(nodes.len())
}

#[cfg(test)]
mod tests {
    use super::{summarize, Announced, NodeNote};
    use holochain_types::prelude::*;

    fn agent(n: u8) -> AgentPubKey {
        AgentPubKey::from_raw_32(vec![n; 32])
    }

    fn node(n: u8, note: &NodeNote) -> Announced {
        Announced {
            note: serde_json::to_string(note).expect("a note serialises"),
            author: agent(n),
            at: Timestamp::from_micros(1_000),
            hours: 168,
        }
    }

    fn desktop(storage: &str, held: u64) -> NodeNote {
        NodeNote {
            kind: "desktop".into(),
            storage: storage.into(),
            version: "0.9.3".into(),
            held_bytes: held,
            ..NodeNote::default()
        }
    }

    #[test]
    fn counts_kinds_copies_and_data() {
        let seed = NodeNote {
            kind: "seed".into(),
            hosted: 9,
            held_bytes: 500,
            version: "0.9.2".into(),
            ..NodeNote::default()
        };
        let nodes = [
            node(1, &desktop("everything", 400)),
            node(2, &desktop("everything", 410)),
            node(3, &desktop("light", 10)),
            node(4, &seed),
            node(
                5,
                &NodeNote {
                    kind: "phone".into(),
                    ..NodeNote::default()
                },
            ),
        ];
        let s = summarize(7, &nodes, &[]);
        assert_eq!(s.nodes.everything, 2);
        assert_eq!(s.nodes.light, 1);
        assert_eq!(s.nodes.seeds, 1);
        assert_eq!(s.nodes.phones, 1);
        assert_eq!(s.nodes.hosted, 9);
        assert_eq!(s.full_nodes, 3);
        assert_eq!(s.fewest_copies, 3);
        assert_eq!(s.total_bytes, 500);
        assert_eq!(s.desktops_online, 3);
        assert!(!s.sharding);
        assert_eq!(s.versions, ["0.9.2", "0.9.3"]);
        // Always on: the seed and the two desktops keeping everything, not the light one.
        assert_eq!((s.always_on_seeds, s.always_on_desktops), (1, 2));
        let mut patchy = node(6, &desktop("everything", 1));
        patchy.hours = 40;
        assert_eq!(summarize(0, &[patchy], &[]).always_on_desktops, 0);
    }

    #[test]
    fn shards_from_thirty_full_nodes() {
        let nodes: Vec<Announced> = (0..30)
            .map(|n| node(n, &desktop("everything", 1)))
            .collect();
        let s = summarize(0, &nodes, &[]);
        assert!(s.sharding);
        assert_eq!(s.fewest_copies, 0);
    }

    #[test]
    fn a_bad_note_counts_as_a_light_desktop_and_servers_list_once_each() {
        let odd = Announced {
            note: "not json".into(),
            author: agent(9),
            at: Timestamp::from_micros(5),
            hours: 0,
        };
        let server = |n: u8| Announced {
            note: r#"{"bootstrap":"https://a"}"#.into(),
            author: agent(n),
            at: Timestamp::from_micros(5),
            hours: 0,
        };
        let s = summarize(0, &[odd], &[server(1), server(1), server(2)]);
        assert_eq!(s.nodes.light, 1);
        assert_eq!(s.servers.len(), 2);
    }
}
