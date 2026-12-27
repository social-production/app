//! A changed app: it imports what it likes and signs what it likes.

use holochain::prelude::*;
use holochain_keystore::AgentPubKeyExt;
use serde::{Deserialize, Serialize};

use super::fill::{v, World};

/// The migrate zome's export and import, with every field in the open.
#[derive(Clone, Deserialize, Debug)]
pub struct Export {
    pub zomes: Vec<String>,
    pub records: Vec<Record>,
    pub start: Option<Start>,
}

#[derive(Clone, Serialize, Deserialize, Debug)]
pub struct Start {
    pub action: Action,
    pub signature: Signature,
}

#[derive(Serialize, Debug)]
pub struct Import {
    pub zomes: Vec<String>,
    pub records: Vec<Record>,
    pub start: Option<Start>,
    pub known: Vec<(ActionHash, ActionHash)>,
}

#[derive(Deserialize, Debug)]
pub struct Done {
    pub moved: Vec<(ActionHash, ActionHash)>,
}

/// What `name` wrote on the old `network`, whole.
pub async fn chain(w: &World, name: &str, network: &str) -> Export {
    let page = v!({ "from": 0, "limit": 200 });
    w.on(name, network, ("migrate", "export_own"), page).await
}

/// Bob writes `records` into the new `network`; the new hashes, or why it refused.
pub async fn bob_imports(
    w: &World,
    network: &str,
    from: &Export,
    records: Vec<Record>,
    start: Option<Start>,
    known: Vec<(ActionHash, ActionHash)>,
) -> Result<Vec<ActionHash>, String> {
    let bob = w.person("bob");
    let cell = Box::pin(w.cell(bob, network)).await.expect("the network");
    let import = Import {
        zomes: from.zomes.clone(),
        records,
        start,
        known,
    };
    let call = w
        .node
        .call(&bob.agent, cell, "migrate", "import_own", import);
    let done: anyhow::Result<Done> = Box::pin(call).await;
    done.map(|d| d.moved.into_iter().map(|(_, new)| new).collect())
        .map_err(|e| format!("{e:#}"))
}

/// The record that creates `made`.
pub fn the(chain: &Export, made: &ActionHash) -> Record {
    let found = chain.records.iter().find(|r| r.action_address() == made);
    found.expect("on the chain").clone()
}

/// `record`'s entry, citing the pass in `new` instead of the one in `old`.
pub fn citing(record: &Record, old: &Action, new: &Action) -> Entry {
    let Some(Entry::App(bytes)) = record.entry().as_option() else {
        panic!("an app entry")
    };
    let mut bytes = bytes.bytes().clone();
    let (old, new) = (hash_of(old), hash_of(new));
    let at = bytes
        .windows(39)
        .position(|w| w == old.get_raw_39())
        .expect("cited");
    bytes[at..at + 39].copy_from_slice(new.get_raw_39());
    Entry::App(AppEntryBytes(SerializedBytes::from(UnsafeBytes::from(
        bytes,
    ))))
}

pub fn refused(done: Result<Vec<ActionHash>, String>, why: &str) {
    let reason = done.expect_err("it must be refused");
    assert!(reason.contains(why), "{reason}");
}

pub fn hash_of(action: &Action) -> ActionHash {
    ActionHash::with_data_sync(action)
}

pub async fn sign(w: &World, who: &AgentPubKey, action: &Action) -> Signature {
    who.sign(w.node.conductor.keystore(), action)
        .await
        .expect("sign")
}
