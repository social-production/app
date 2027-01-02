//! People search for web's Search page (`/index/people?q=`): the archivist reads every
//! profile in the directory now and then and keeps names and bios here, so guests can search
//! people too without listing the directory themselves. Ranking follows web-backend's
//! `search.py`: exact name, then prefix, then anywhere in the name or bio.

use std::collections::HashSet;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;

use holo_hash::AgentPubKeyB64;
use holochain_types::prelude::*;
use serde::{Deserialize, Serialize};
use tokio::sync::RwLock;

use crate::network::NetworkIndex;
use crate::Calls;

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PersonCard {
    pub agent: String,
    pub name: String,
    pub bio: String,
    /// A bot review found the account is a bot (ADR 0074; web's `pausedUsernames`).
    #[serde(skip)]
    pub paused: bool,
}

/// The part of `get_standing` the index reads.
#[derive(Debug, Deserialize)]
struct Standing {
    level: String,
}

/// The profile fields search needs (mirrors the identity zome's `Profile`).
#[derive(Debug, Deserialize)]
struct Profile {
    name: String,
    bio: String,
}

/// The directory's index: its people, and the nodes heard from lately (the Network page, ADR
/// 0132), both read from the directory by the same archivist. The flag says a round has
/// finished, so an empty list means "nobody has a profile yet", not "not read yet".
#[derive(Clone, Debug, Default)]
pub struct PeopleIndex(
    Arc<RwLock<Vec<PersonCard>>>,
    NetworkIndex,
    Arc<AtomicBool>,
    /// Everybody is here, from a round or from this node's last run.
    Arc<AtomicBool>,
);

impl PeopleIndex {
    /// The nodes' summary for the Network page.
    #[must_use]
    pub fn network(&self) -> &NetworkIndex {
        &self.1
    }

    /// People whose name or bio contains `query` (case-insensitive), best match first.
    pub async fn search(&self, query: &str, limit: usize) -> Vec<PersonCard> {
        rank(&self.0.read().await, query, limit)
    }

    /// Everybody, by name: an app that reads each profile itself needs many seconds for 200.
    /// `None` while the first round is still reading them.
    pub async fn by_name(&self, limit: usize) -> Option<Vec<PersonCard>> {
        if !self.3.load(Ordering::Acquire) {
            return None;
        }
        let mut all = self.everyone().await;
        all.sort_by_key(|p| p.name.to_lowercase());
        all.truncate(limit);
        Some(all)
    }

    /// Whether the directory has a profile for `agent`; `None` for somebody
    /// unknown until the first round has finished (right after a start): nobody can tell yet. A log-in uses it to tell a
    /// phrase with an account here from one without (ADR 0128). On a new network with no
    /// profiles yet the answer is `false`: a restore would otherwise wait forever for a
    /// history that doesn't exist.
    pub async fn knows(&self, agent: &str) -> Option<bool> {
        if self.0.read().await.iter().any(|p| p.agent == agent) {
            return Some(true);
        }
        self.2.load(Ordering::Acquire).then_some(false)
    }

    /// Everyone the last run of this node knew (`kept.rs`), until the first round has finished:
    /// somebody who isn't among them may still have joined since.
    pub(crate) async fn remember(&self, people: Vec<PersonCard>) {
        self.3.store(!people.is_empty(), Ordering::Release);
        *self.0.write().await = people;
    }

    pub(crate) async fn everyone(&self) -> Vec<PersonCard> {
        self.0.read().await.clone()
    }

    /// Everyone a bot review paused, for web's "Paused" badge on author lines.
    pub async fn paused(&self) -> Vec<String> {
        let people = self.0.read().await;
        people
            .iter()
            .filter(|p| p.paused)
            .map(|p| p.agent.clone())
            .collect()
    }
}

fn rank(people: &[PersonCard], query: &str, limit: usize) -> Vec<PersonCard> {
    let needle = query.trim().to_lowercase();
    if needle.is_empty() {
        return Vec::new();
    }
    let mut found: Vec<(u8, &PersonCard)> = people
        .iter()
        .filter_map(|p| {
            let name = p.name.to_lowercase();
            let score = if name == needle {
                0
            } else if name.starts_with(&needle) {
                1
            } else if name.contains(&needle) || p.bio.to_lowercase().contains(&needle) {
                2
            } else {
                return None;
            };
            Some((score, p))
        })
        .collect();
    found.sort_by(|a, b| {
        a.0.cmp(&b.0)
            .then_with(|| a.1.name.to_lowercase().cmp(&b.1.name.to_lowercase()))
    });
    found
        .into_iter()
        .take(limit)
        .map(|(_, p)| p.clone())
        .collect()
}

/// Re-read every profile in the directory into `people`. Returns how many. Who isn't in it yet is read
/// first and added at once: a round over everybody takes a while, and a newcomer waited for its end.
pub async fn people_round(
    calls: &impl Calls,
    directory: &CellId,
    people: &PeopleIndex,
) -> anyhow::Result<usize> {
    let keys: Vec<AgentPubKey> = calls.call(directory, "identity", "list_people", ()).await?;
    add_new(calls, directory, people, &keys).await;
    let mut found = Vec::with_capacity(keys.len());
    for key in keys {
        found.extend(read_person(calls, directory, key).await);
    }
    let count = found.len();
    *people.0.write().await = found;
    people.2.store(true, Ordering::Release);
    people.3.store(true, Ordering::Release);
    Ok(count)
}

/// Between two rounds over everybody: only who has joined since. Returns how many.
pub async fn newcomers_round(
    calls: &impl Calls,
    directory: &CellId,
    people: &PeopleIndex,
) -> anyhow::Result<usize> {
    let keys: Vec<AgentPubKey> = calls.call(directory, "identity", "list_people", ()).await?;
    Ok(add_new(calls, directory, people, &keys).await)
}

async fn add_new(
    calls: &impl Calls,
    directory: &CellId,
    people: &PeopleIndex,
    keys: &[AgentPubKey],
) -> usize {
    let everyone = people.everyone().await;
    let known: HashSet<String> = everyone.into_iter().map(|p| p.agent).collect();
    let mut added = 0;
    for key in keys {
        if known.contains(&AgentPubKeyB64::from(key.clone()).to_string()) {
            continue;
        }
        if let Some(card) = read_person(calls, directory, key.clone()).await {
            people.0.write().await.push(card);
            added += 1;
        }
    }
    added
}

/// One person as the index keeps them; `None` without a profile, or if it couldn't be read.
async fn read_person(
    calls: &impl Calls,
    directory: &CellId,
    key: AgentPubKey,
) -> Option<PersonCard> {
    let profile: Option<Profile> = calls
        .call(directory, "identity", "get_profile", key.clone())
        .await
        .unwrap_or(None);
    let p = profile?;
    let standing: Option<Standing> = calls
        .call(directory, "identity", "get_standing", key.clone())
        .await
        .ok();
    Some(PersonCard {
        agent: AgentPubKeyB64::from(key).to_string(),
        name: p.name,
        bio: p.bio,
        paused: standing.is_some_and(|s| s.level == "Paused"),
    })
}

#[cfg(test)]
#[path = "people_tests.rs"]
mod tests;
