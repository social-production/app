//! A small neighbourhood on a seed node: one of every kind of record (ADR 0188).

use account::Seed as Words;
use holo_hash::AgentPubKeyB64;
use holochain::prelude::*;
use rmpv::Value;

use super::see::Ask;
use super::*;

/// Someone with an account hosted here.
pub struct Person {
    pub name: &'static str,
    pub words: Words,
    pub key: AgentPubKey,
    /// The device they write with on this seed.
    pub agent: AgentPubKey,
}

pub struct World {
    pub node: Node,
    pub people: Vec<Person>,
}

/// A map with these fields.
macro_rules! v {
    ({ $($key:literal : $value:expr),* $(,)? }) => {
        rmpv::Value::Map(vec![$(($key.into(), $crate::node::moving_tests::fill::V::from($value).0)),*])
    };
}
pub(super) use v;

pub struct V(pub Value);
macro_rules! plain {
    ($($t:ty),*) => { $(impl From<$t> for V { fn from(v: $t) -> Self { Self(v.into()) } })* };
}
plain!(&str, String, bool, i32, i64, u64, Value);
impl From<&ActionHash> for V {
    fn from(v: &ActionHash) -> Self {
        Self(Value::Binary(v.get_raw_39().to_vec()))
    }
}
impl From<&AgentPubKey> for V {
    fn from(v: &AgentPubKey) -> Self {
        Self(Value::Binary(v.get_raw_39().to_vec()))
    }
}
impl From<&EntryHash> for V {
    fn from(v: &EntryHash) -> Self {
        Self(Value::Binary(v.get_raw_39().to_vec()))
    }
}
impl<T: Into<V>> From<Option<T>> for V {
    fn from(v: Option<T>) -> Self {
        Self(v.map_or(Value::Nil, |v| v.into().0))
    }
}
impl<T: Into<V>> From<Vec<T>> for V {
    fn from(v: Vec<T>) -> Self {
        Self(Value::Array(v.into_iter().map(|v| v.into().0).collect()))
    }
}

pub const NONE: Option<&str> = None;

pub fn val(v: impl Into<V>) -> Value {
    v.into().0
}

/// A call about one space.
pub fn within(space: &ActionHash, input: impl Into<V>) -> Value {
    v!({ "space": space, "input": input.into().0 })
}

pub fn list(items: Vec<Value>) -> Value {
    Value::Array(items)
}

pub fn soon(minutes: i64) -> i64 {
    Timestamp::now().as_micros() + minutes * 60_000_000
}

impl World {
    pub fn key(&self, name: &str) -> &AgentPubKey {
        &self.person(name).key
    }

    pub fn person(&self, name: &str) -> &Person {
        self.people
            .iter()
            .find(|p| p.name == name)
            .expect("somebody")
    }

    pub async fn app(&self, person: &Person) -> AppInfo {
        let id = app_id(&person.key, &self.node.happ_version);
        Box::pin(self.node.enable(&id)).await.expect("their app")
    }

    /// `network` is a role, or a clone's seed.
    pub async fn cell(&self, person: &Person, network: &str) -> Option<CellId> {
        cell_of(&Box::pin(self.app(person)).await, network)
    }

    pub async fn cells(&self, person: &Person) -> Vec<CellId> {
        let app = self.app(person).await;
        let cells = app.cell_info.values().flatten();
        cells
            .filter_map(|c| match c {
                CellInfo::Provisioned(c) => Some(c.cell_id.clone()),
                CellInfo::Cloned(c) => Some(c.cell_id.clone()),
                CellInfo::Stem(_) => None,
            })
            .collect()
    }

    /// A call as `name`, which must work.
    pub async fn on<O>(&self, name: &str, network: &str, call: (&str, &str), input: Value) -> O
    where
        O: serde::de::DeserializeOwned + std::fmt::Debug,
    {
        let person = self.person(name);
        let cell = self.cell(person, network).await.expect("their network");
        Box::pin(self.as_device(&person.agent, cell, call, input)).await
    }

    pub async fn as_device<O>(
        &self,
        agent: &AgentPubKey,
        cell: CellId,
        (zome, func): (&str, &str),
        input: Value,
    ) -> O
    where
        O: serde::de::DeserializeOwned + std::fmt::Debug,
    {
        // The record a call cites may still be on its way through validation.
        let mut tries = 0;
        loop {
            let call = self
                .node
                .call(agent, cell.clone(), zome, func, input.clone());
            let done: anyhow::Result<O> = Box::pin(call).await;
            match done {
                Ok(done) => return done,
                Err(e) if tries == 5 => panic!("{zome}/{func} {input}: {e:#}"),
                Err(_) => tries += 1,
            }
            tokio::time::sleep(Duration::from_millis(700)).await;
        }
    }

    /// `person` joins the clone of `role` with `seed`, with `proof` or their own pass.
    pub async fn join(&self, name: &str, role: &str, seed: &str) {
        let person = self.person(name);
        let mut invited: Vec<Value> = Vec::new();
        for _ in 0..20 {
            invited = self
                .on(name, "conversation", ("messages", "inbox"), Value::Nil)
                .await;
            let mine = seed.starts_with(&AgentPubKeyB64::from(person.key.clone()).to_string());
            if mine || invited.iter().any(|i| i["seed"].as_str() == Some(seed)) {
                break;
            }
            // The invitation is on its way.
            tokio::time::sleep(Duration::from_millis(500)).await;
        }
        let with = invited.iter().find(|i| i["seed"].as_str() == Some(seed));
        let proof = match with.map(|i| i["proof"].clone()) {
            Some(proof) if !proof.is_nil() => proof,
            _ => {
                // Before ADR 0188 it took nothing (`how_long_reads_take`).
                let old = std::env::var("SP_TEST_HAPP").is_ok();
                let own = if old { Value::Nil } else { val(seed) };
                self.on(name, "conversation", ("messages", "joining"), own)
                    .await
            }
        };
        let proof = proof.as_slice().map(<[u8]>::to_vec);
        let payload = CreateCloneCellPayload {
            role_name: role.into(),
            modifiers: DnaModifiersOpt::none().with_network_seed(seed.to_string()),
            membrane_proof: proof
                .map(|p| std::sync::Arc::new(SerializedBytes::from(UnsafeBytes::from(p)))),
            name: Some("clone".into()),
        };
        let app = app_id(&person.key, &self.node.happ_version);
        self.node
            .conductor
            .clone()
            .create_clone_cell(&app, payload)
            .await
            .unwrap_or_else(|e| panic!("{name} joins {seed}: {e:?}"));
    }

    /// Another device of `name`'s, let in with their words, and its app, named `id`.
    pub async fn device(&self, name: &str, id: &str, happ: &Path) -> (AgentPubKey, AppInfo) {
        let person = self.person(name);
        let device = self.node.node_key(id).await.expect("a key");
        let pass = account::joining(&person.words, &device).expect("a pass");
        self.node
            .install(id, &device, happ, Some(pass))
            .await
            .expect("installed");
        let app = Box::pin(self.node.enable(id)).await.expect("enabled");
        (device, app)
    }
}

pub fn cell_of(app: &AppInfo, network: &str) -> Option<CellId> {
    if let Ok(cell) = provisioned(app, network) {
        return Some(cell);
    }
    app.cell_info.values().flatten().find_map(|c| match c {
        CellInfo::Cloned(c) if c.dna_modifiers.network_seed == network => Some(c.cell_id.clone()),
        _ => None,
    })
}

/// A chat's or a private event's seed, by `creator`.
pub fn clone_seed(creator: &AgentPubKey, kind: &str) -> String {
    let creator = AgentPubKeyB64::from(creator.clone());
    format!("{creator}.{kind}.abcdefghijklmnopqrstuv")
}

/// The question, in every network it makes sense in.
pub fn ask(network: &str, zome: &'static str, func: &'static str, input: impl Into<V>) -> Ask {
    (network.to_string(), zome, func, input.into().0)
}

pub const NO_HASH: Option<&ActionHash> = None;

pub fn hash(v: &Value) -> ActionHash {
    ActionHash::from_raw_39(v.as_slice().expect("a hash").to_vec())
}

/// What a public space's listing names it by.
pub fn public_seed(creator: &AgentPubKey, space: &ActionHash) -> String {
    let creator = holo_hash::AgentPubKeyB64::from(creator.clone());
    format!(
        "{creator}.space.{}",
        holo_hash::ActionHashB64::from(space.clone())
    )
}

/// Bytes with a hash's three-byte prefix in them now and then, as any photo has.
pub fn photo(prefixes: usize) -> Vec<u8> {
    let mut out: Vec<u8> = (0..5_000_u32)
        .map(|n| u8::try_from(n * 7 % 251).unwrap_or(0))
        .collect();
    for n in 0..prefixes {
        out[n * 700..n * 700 + 3].copy_from_slice(&[0x84, 0x29, 0x24]);
    }
    out
}
