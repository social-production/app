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
pub struct PeopleIndex(Arc<RwLock<Vec<PersonCard>>>, NetworkIndex, Arc<AtomicBool>);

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
    let mut keys: Vec<AgentPubKey> = calls.call(directory, "identity", "list_people", ()).await?;
    let known: HashSet<String> = people
        .everyone()
        .await
        .into_iter()
        .map(|p| p.agent)
        .collect();
    let new = |key: &AgentPubKey| !known.contains(&AgentPubKeyB64::from(key.clone()).to_string());
    keys.sort_by_key(|key| !new(key));
    let mut found = Vec::with_capacity(keys.len());
    for key in keys {
        let newcomer = new(&key);
        let profile: Option<Profile> = calls
            .call(directory, "identity", "get_profile", key.clone())
            .await
            .unwrap_or(None);
        let Some(p) = profile else { continue };
        let standing: Option<Standing> = calls
            .call(directory, "identity", "get_standing", key.clone())
            .await
            .ok();
        let card = PersonCard {
            agent: AgentPubKeyB64::from(key).to_string(),
            name: p.name,
            bio: p.bio,
            paused: standing.is_some_and(|s| s.level == "Paused"),
        };
        if newcomer {
            people.0.write().await.push(card.clone());
        }
        found.push(card);
    }
    let count = found.len();
    *people.0.write().await = found;
    people.2.store(true, Ordering::Release);
    Ok(count)
}

#[cfg(test)]
mod tests {
    use std::fmt::Debug;
    use std::sync::atomic::{AtomicBool, Ordering};

    use holo_hash::AgentPubKeyB64;
    use holochain_types::prelude::*;
    use serde::{de::DeserializeOwned, Serialize};

    use super::{people_round, rank, PeopleIndex, PersonCard};
    use crate::Calls;

    fn person(name: &str, bio: &str) -> PersonCard {
        PersonCard {
            agent: name.into(),
            name: name.into(),
            bio: bio.into(),
            paused: false,
        }
    }

    #[test]
    fn exact_then_prefix_then_anywhere() {
        let people = [
            person("annabel", ""),
            person("joann", ""),
            person("ann", ""),
            person("bob", "friends with Ann"),
            person("carl", ""),
        ];
        let names: Vec<String> = rank(&people, "Ann", 10)
            .into_iter()
            .map(|p| p.name)
            .collect();
        assert_eq!(names, ["ann", "annabel", "bob", "joann"]);
        assert!(rank(&people, "  ", 10).is_empty());
        assert_eq!(rank(&people, "ann", 2).len(), 2);
    }

    /// A directory of two: "ann", known since the last round, and "bob", who has just joined. Ann's
    /// profile notes whether Bob can be found by the time it is read.
    struct Directory {
        index: PeopleIndex,
        found_early: AtomicBool,
    }

    fn key(n: u8) -> AgentPubKey {
        AgentPubKey::from_raw_36(vec![n; 36])
    }

    impl Calls for Directory {
        async fn call<I, O>(&self, _: &CellId, _: &str, func: &str, input: I) -> anyhow::Result<O>
        where
            I: Serialize + Debug + Send,
            O: DeserializeOwned + Debug + Send,
        {
            let bob = format!("{input:?}") == format!("{:?}", key(2));
            let answer = match func {
                "list_people" => ExternIO::encode(vec![key(1), key(2)])?,
                "get_profile" => {
                    if !bob {
                        let early = !self.index.search("bob", 5).await.is_empty();
                        self.found_early.store(early, Ordering::Release);
                    }
                    let name = if bob { "bob" } else { "ann" };
                    ExternIO::encode(serde_json::json!({ "name": name, "bio": "" }))?
                }
                _ => ExternIO::encode(serde_json::json!({ "level": "New" }))?,
            };
            Ok(answer.decode()?)
        }
    }

    #[tokio::test]
    async fn a_newcomer_is_found_before_everybody_has_been_read_again() {
        let index = PeopleIndex::default();
        let mut ann = person("ann", "");
        ann.agent = AgentPubKeyB64::from(key(1)).to_string();
        index.remember(vec![ann]).await;
        let directory = Directory {
            index: index.clone(),
            found_early: AtomicBool::new(false),
        };
        let cell = CellId::new(DnaHash::from_raw_36(vec![0; 36]), key(9));
        assert_eq!(people_round(&directory, &cell, &index).await.unwrap(), 2);
        assert!(directory.found_early.load(Ordering::Acquire));
        assert_eq!(index.search("bob", 5).await.len(), 1, "listed once");
    }

    #[tokio::test]
    async fn knows_is_unsure_until_a_round_then_answers_even_when_empty() {
        let index = PeopleIndex::default();
        assert_eq!(index.knows("ann").await, None);
        index.2.store(true, Ordering::Release);
        assert_eq!(index.knows("ann").await, Some(false));
        index.0.write().await.push(person("ann", ""));
        assert_eq!(index.knows("ann").await, Some(true));
    }
}
