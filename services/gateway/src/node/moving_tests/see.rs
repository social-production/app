//! What each person sees, as plain values, so that it can be compared before and after a move.

use std::collections::{BTreeMap, BTreeSet};

use holochain::prelude::*;
use holochain_types::prelude::ActionHashB64;
use rmpv::Value;

use super::fill::{Person, World};

/// One question: the network (a role, or a clone's seed), the zome, the function and its input.
pub type Ask = (String, &'static str, &'static str, Value);
/// Every answer a person got, by the question.
pub type Seen = BTreeMap<String, Value>;
/// Old action hashes and what they are now.
pub type Names = BTreeMap<Vec<u8>, Vec<u8>>;

/// These differ in every network: a device's own pass, and the proof to join a chat with.
const OTHERS: [&str; 2] = ["pass", "proof"];

fn is_action(raw: &[u8]) -> bool {
    raw.len() == 39 && raw.starts_with(&[0x84, 0x29, 0x24])
}

/// Every hash written as text in `text`, with where it starts.
fn in_text(text: &str) -> Vec<(usize, ActionHash)> {
    text.match_indices("uhCkk")
        .filter_map(|(at, _)| {
            let hash = ActionHashB64::from_b64_str(text.get(at..at + 53)?).ok()?;
            Some((at, hash.into()))
        })
        .collect()
}

/// `value` with each action hash replaced by its new name.
pub fn renamed(value: &Value, names: &Names) -> Value {
    match value {
        Value::Binary(raw) => names
            .get(raw)
            .map_or_else(|| value.clone(), |new| Value::Binary(new.clone())),
        Value::String(text) => {
            let mut out = text.as_str().unwrap_or_default().to_string();
            for (at, hash) in in_text(&out.clone()) {
                if let Some(new) = names.get(hash.get_raw_39()) {
                    let new = ActionHashB64::from(ActionHash::from_raw_39(new.clone()));
                    out.replace_range(at..at + 53, &new.to_string());
                }
            }
            out.into()
        }
        Value::Array(all) => Value::Array(all.iter().map(|v| renamed(v, names)).collect()),
        Value::Map(all) => {
            let mut fields: Vec<(Value, Value)> = all
                .iter()
                .filter(|(k, _)| !k.as_str().is_some_and(|k| OTHERS.contains(&k)))
                .map(|(k, v)| (renamed(k, names), renamed(v, names)))
                .collect();
            fields.sort_by_key(|(k, _)| k.to_string());
            Value::Map(fields)
        }
        _ => value.clone(),
    }
}

fn hashes(value: &Value, out: &mut BTreeSet<Vec<u8>>) {
    match value {
        Value::Binary(raw) if is_action(raw) => drop(out.insert(raw.clone())),
        Value::String(text) => out.extend(
            in_text(text.as_str().unwrap_or_default())
                .into_iter()
                .map(|(_, h)| h.get_raw_39().to_vec()),
        ),
        Value::Array(all) => all.iter().for_each(|v| hashes(v, out)),
        Value::Map(all) => all.iter().for_each(|(k, v)| {
            hashes(k, out);
            hashes(v, out);
        }),
        _ => {}
    }
}

/// Ask everything of everyone until two rounds in a row say the same.
pub async fn everyone(world: &World, asks: &[Ask], names: &Names) -> BTreeMap<String, Seen> {
    let mut before = BTreeMap::new();
    for _ in 0..12 {
        let mut now = BTreeMap::new();
        for person in &world.people {
            now.insert(
                person.name.to_string(),
                one(world, person, asks, names).await,
            );
        }
        if now == before {
            return now;
        }
        before = now;
        tokio::time::sleep(std::time::Duration::from_secs(2)).await;
    }
    panic!("what people see keeps changing");
}

async fn one(world: &World, person: &Person, asks: &[Ask], names: &Names) -> Seen {
    let mut out = Seen::new();
    for (network, zome, func, input) in asks {
        let Some(cell) = world.cell(person, network).await else {
            continue;
        };
        let answer: anyhow::Result<Value> = world
            .node
            .call(&person.agent, cell, zome, func, renamed(input, names))
            .await;
        let answer = answer.unwrap_or_else(|e| format!("refused: {e:#}").into());
        let short = network.rsplit('.').nth(1).unwrap_or(network);
        out.insert(format!("{short} {zome}/{func} {input}"), answer);
    }
    out
}

/// Print each question's time in milliseconds, the middle one of nine per person.
pub async fn timed(world: &World, asks: &[Ask], names: &Names, when: &str) {
    let mut all: BTreeMap<String, u128> = BTreeMap::new();
    for person in &world.people {
        for (network, zome, func, input) in asks {
            let Some(cell) = world.cell(person, network).await else {
                continue;
            };
            let input = renamed(input, names);
            let mut took = Vec::new();
            for _ in 0..9 {
                let (cell, input) = (cell.clone(), input.clone());
                let start = std::time::Instant::now();
                let call = world.node.call(&person.agent, cell, zome, func, input);
                let _: Value = call.await.expect("an answer");
                took.push(start.elapsed().as_micros());
            }
            took.sort_unstable();
            *all.entry(format!("{zome}/{func}")).or_default() += took[4];
        }
    }
    for (what, micros) in &all {
        println!("TIME {when} {what} {}", micros / 1_000);
    }
    let sum: u128 = all.values().sum();
    println!("TIME {when} all {}", sum / 1_000);
}

/// Where everything `seen` names is now, asking each network of each person.
pub async fn names(world: &World, seen: &BTreeMap<String, Seen>) -> Names {
    let mut old = BTreeSet::new();
    seen.values()
        .flat_map(BTreeMap::values)
        .for_each(|v| hashes(v, &mut old));
    let asked: Vec<ActionHash> = old.iter().cloned().map(ActionHash::from_raw_39).collect();
    let mut out = Names::new();
    for person in &world.people {
        for cell in world.cells(person).await {
            let now: Vec<Option<ActionHash>> = world
                .node
                .call(&person.agent, cell, "migrate", "resolve", asked.clone())
                .await
                .expect("resolve");
            for (old, new) in asked.iter().zip(now) {
                if let Some(new) = new {
                    out.insert(old.get_raw_39().to_vec(), new.get_raw_39().to_vec());
                }
            }
        }
    }
    out
}

/// What isn't the same after the move, in words.
pub fn differences(
    before: &BTreeMap<String, Seen>,
    after: &BTreeMap<String, Seen>,
    names: &Names,
) -> Vec<String> {
    let mut out = Vec::new();
    for (person, was) in before {
        for (ask, was) in was {
            let is = after.get(person).and_then(|s| s.get(ask)).cloned();
            let mut is = renamed(&is.unwrap_or(Value::Nil), &Names::new());
            let mut was = renamed(was, names);
            // Listed by hash, so in no order that means anything.
            if ask.contains("/my_") {
                sort(&mut is);
                sort(&mut was);
            }
            if was != is {
                out.push(format!("{person}: {ask}\n  was {was}\n  is  {is}"));
            }
        }
    }
    out
}

fn sort(list: &mut Value) {
    if let Value::Array(all) = list {
        all.sort_by_key(ToString::to_string);
    }
}
