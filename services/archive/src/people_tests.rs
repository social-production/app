use std::fmt::Debug;
use std::sync::atomic::{AtomicBool, Ordering};

use holo_hash::AgentPubKeyB64;
use holochain_types::prelude::*;
use serde::{de::DeserializeOwned, Serialize};

use super::{newcomers_round, people_round, rank, PeopleIndex, PersonCard};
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
    assert_eq!(
        people_round(&directory, &cell, &index)
            .await
            .expect("a round"),
        2
    );
    assert!(directory.found_early.load(Ordering::Acquire));
    assert_eq!(index.search("bob", 5).await.len(), 1, "listed once");
}

#[tokio::test]
async fn everybody_is_listed_by_name() {
    let index = PeopleIndex::default();
    assert!(index.by_name(9).await.is_none(), "not read yet");
    let people = ["bob", "Cat", "ann"].map(|n| person(n, ""));
    index.remember(people.to_vec()).await;
    let names = |all: Option<Vec<PersonCard>>| {
        all.into_iter()
            .flatten()
            .map(|p| p.name)
            .collect::<Vec<_>>()
    };
    assert_eq!(names(index.by_name(9).await), ["ann", "bob", "Cat"]);
    assert_eq!(names(index.by_name(2).await), ["ann", "bob"]);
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

#[tokio::test]
async fn between_rounds_only_newcomers_are_read() {
    let index = PeopleIndex::default();
    let mut ann = person("ann", "");
    ann.agent = AgentPubKeyB64::from(key(1)).to_string();
    index.remember(vec![ann]).await;
    let directory = Directory {
        index: index.clone(),
        found_early: AtomicBool::new(false),
    };
    let cell = CellId::new(DnaHash::from_raw_36(vec![0; 36]), key(9));
    let round = || newcomers_round(&directory, &cell, &index);
    assert_eq!(round().await.expect("a round"), 1);
    assert_eq!(round().await.expect("a round"), 0);
    assert_eq!(index.search("bob", 5).await.len(), 1);
}
