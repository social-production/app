//! ADR 0188: what a stranger can't do with other people's old records. Bob's app is changed: it
//! imports what he likes, and says what he likes about where things moved.

use holochain::prelude::*;
use holochain_keystore::AgentPubKeyExt;
use rmpv::Value;
use serde::{Deserialize, Serialize};

use super::fill::{ask, clone_seed, v, val, World};
use super::records::hash;
use super::see::{everyone, Names};
use super::whole::{founded, invite, neighbourhood};
use super::*;

/// The migrate zome's export and import, with every field in the open.
#[derive(Clone, Deserialize, Debug)]
struct Export {
    zomes: Vec<String>,
    records: Vec<Record>,
    start: Option<Start>,
}

#[derive(Clone, Serialize, Deserialize, Debug)]
struct Start {
    action: Action,
    signature: Signature,
}

#[derive(Serialize, Debug)]
struct Import {
    zomes: Vec<String>,
    records: Vec<Record>,
    start: Option<Start>,
    known: Vec<(ActionHash, ActionHash)>,
}

#[derive(Deserialize, Debug)]
struct Done {
    moved: Vec<(ActionHash, ActionHash)>,
}

/// What `name` wrote on the old `network`, whole.
async fn chain(w: &World, name: &str, network: &str) -> Export {
    let page = v!({ "from": 0, "limit": 200 });
    w.on(name, network, ("migrate", "export_own"), page).await
}

/// Bob writes `records` into the new `network`; the new hashes, or why it refused.
async fn bob_imports(
    w: &World,
    network: &str,
    from: &Export,
    records: Vec<Record>,
    start: Option<Start>,
    known: Vec<(ActionHash, ActionHash)>,
) -> Result<Vec<ActionHash>, String> {
    let bob = w.person("bob");
    let cell = w.cell(bob, network).await.expect("the network");
    let import = Import {
        zomes: from.zomes.clone(),
        records,
        start,
        known,
    };
    let done: anyhow::Result<Done> = w
        .node
        .call(&bob.agent, cell, "migrate", "import_own", import)
        .await;
    done.map(|d| d.moved.into_iter().map(|(_, new)| new).collect())
        .map_err(|e| format!("{e:#}"))
}

/// The record that creates `made`.
fn the(chain: &Export, made: &ActionHash) -> Record {
    let found = chain.records.iter().find(|r| r.action_address() == made);
    found.expect("on the chain").clone()
}

/// Two bugs by Ann, one vote of hers, and a message in a chat with Bob.
struct Old {
    ann: Export,
    chat: Export,
    bugs: [ActionHash; 2],
    direct: String,
    group: String,
}

async fn before(w: &World) -> Old {
    let identity = |f| ("identity", f);
    let mut bugs = Vec::new();
    for title in ["Links", "Dark mode"] {
        let bug = v!({ "kind": "bug", "title": title, "description": "It runs off." });
        let made: Value = w
            .on("ann", "directory", identity("create_feedback"), bug)
            .await;
        bugs.push(hash(&made["id"]));
    }
    let vote = v!({ "id": &bugs[0], "direction": "up" });
    let _: Value = w
        .on("ann", "directory", identity("vote_feedback"), vote)
        .await;
    let ann = w.key("ann").clone();
    let (direct, group) = (clone_seed(&ann, "direct"), clone_seed(&ann, "group"));
    for seed in [&direct, &group] {
        w.join("ann", "conversation", seed).await;
        let start = v!({ "members": vec![w.key("bob")], "title": seed.contains("group").then_some("Seeds") });
        let () = w.on("ann", seed, ("messages", "start_chat"), start).await;
        invite(w, "ann", "bob", seed).await;
        w.join("bob", "conversation", seed).await;
    }
    let post = v!({ "body": "Only between us", "reply_to": None::<&ActionHash>, "attachments": super::fill::list(vec![]) });
    let _: ActionHash = w
        .on("ann", &direct, ("messages", "post_message"), post)
        .await;
    Old {
        ann: chain(w, "ann", "directory").await,
        chat: chain(w, "ann", &direct).await,
        bugs: bugs.try_into().expect("two"),
        direct,
        group,
    }
}

#[tokio::test(flavor = "multi_thread")]
async fn a_stranger_cannot_move_things_as_somebody_elses() {
    let seed = founded().await;
    let mut w = Box::pin(neighbourhood(&seed)).await;
    let old = Box::pin(before(&w)).await;
    // Ann's laptop writes after she removed it.
    let late = Box::pin(late(&w, &seed)).await;
    let moved = Box::pin(seed.after.migrate_hosted(&seed.store, &seed.next)).await;
    println!("{moved:?}");
    w.node = seed.after.clone();

    Box::pin(passes(&w, &old)).await;
    Box::pin(contents(&w, &old)).await;
    Box::pin(chats(&w, &old)).await;
    Box::pin(removed(&w, &late)).await;
    seed.close().await;
}

/// A pass that names somebody else, or none, moves nothing.
async fn passes(w: &World, old: &Old) {
    let bug = the(&old.ann, &old.bugs[0]);
    let real = old.ann.start.clone().expect("Ann's device has a pass");
    let none = bob_imports(w, "directory", &old.ann, vec![bug.clone()], None, vec![]).await;
    assert_eq!(none, Ok(vec![]), "nobody can tell whose it is, so it waits");

    // Bob's device says it is Ann's: a pass he wrote himself, at the start of a chain he made up,
    // cited by a report he signed.
    let bob = w.person("bob");
    let mut joining = pass_proof::joined(&real.action).expect("joined");
    joining.pass.as_mut().expect("a pass").steps[0].device = bob.agent.clone();
    let mut start = real.action.clone();
    start.header.author = bob.agent.clone();
    if let ActionData::AgentValidationPkg(data) = &mut start.data {
        let proof = SerializedBytes::try_from(joining).expect("encoded");
        data.membrane_proof = Some(std::sync::Arc::new(proof));
    }
    let forged = Start {
        signature: sign(w, &bob.agent, &start).await,
        action: start,
    };
    let entry = citing(&bug, &real.action, &forged.action);
    let mut action = bug.action().clone();
    action.header.author = bob.agent.clone();
    if let ActionData::Create(create) = &mut action.data {
        create.entry_hash = EntryHash::with_data_sync(&entry);
    }
    let signature = sign(w, &bob.agent, &action).await;
    let mine =
        SignedActionHashed::with_presigned(ActionHashed::from_content_sync(action), signature);
    let mine = vec![Record::new(mine, RecordEntry::Present(entry))];
    let done = bob_imports(w, "directory", &old.ann, mine, Some(forged), vec![]).await;
    refused(done, "signed, whole record");
}

/// `record`'s entry, citing the pass in `new` instead of the one in `old`.
fn citing(record: &Record, old: &Action, new: &Action) -> Entry {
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

/// Changed words, and a vote put on something else.
async fn contents(w: &World, old: &Old) {
    let start = old.ann.start.clone();
    let bug = the(&old.ann, &old.bugs[0]);
    let words = bug.entry().as_option().expect("entry").clone();
    let Entry::App(bytes) = &words else {
        panic!("an app entry")
    };
    let mut bytes = bytes.bytes().clone();
    let at = bytes
        .windows(5)
        .position(|w| w == b"Links")
        .expect("the title");
    bytes[at..at + 5].copy_from_slice(b"Drugs");
    let entry = Entry::App(AppEntryBytes(SerializedBytes::from(UnsafeBytes::from(
        bytes,
    ))));
    let changed = Record::new(bug.signed_action, RecordEntry::Present(entry));
    let done = bob_imports(
        w,
        "directory",
        &old.ann,
        vec![changed],
        start.clone(),
        vec![],
    )
    .await;
    refused(done, "signed, whole record");

    let on_first = |r: &&Record| {
        matches!(&r.action().data, ActionData::CreateLink(l)
            if l.base_address == AnyLinkableHash::from(old.bugs[0].clone()))
    };
    let vote = old.ann.records.iter().find(on_first);
    let vote = vote.expect("Ann's vote").clone();
    let names = resolve(w, &old.bugs).await;
    let elsewhere = vec![(old.bugs[0].clone(), names[1].clone())];
    let done = bob_imports(
        w,
        "directory",
        &old.ann,
        vec![vote.clone()],
        start.clone(),
        elsewhere,
    )
    .await;
    refused(done, "points at what its original did");
    // The same, honestly: a second copy, which nobody sees twice.
    let done = bob_imports(w, "directory", &old.ann, vec![vote], start, vec![]).await;
    assert!(done.is_ok(), "{done:?}");
}

async fn resolve(w: &World, old: &[ActionHash]) -> Vec<ActionHash> {
    let asked = super::fill::list(old.iter().map(val).collect());
    let now: Vec<Option<ActionHash>> = w
        .on("bob", "directory", ("migrate", "resolve"), asked)
        .await;
    now.into_iter().map(|n| n.expect("moved")).collect()
}

/// What Ann said to Bob alone can't be put into another chat as said there.
async fn chats(w: &World, old: &Old) {
    let start = old.chat.start.clone();
    let messages = old.chat.records.iter().filter(|r| {
        let entry = r.entry().as_option();
        matches!(entry, Some(Entry::App(b)) if b.bytes().windows(7).any(|w| w == b"between"))
    });
    let messages: Vec<Record> = messages.cloned().collect();
    assert_eq!(messages.len(), 1);
    let there = bob_imports(
        w,
        &old.group,
        &old.chat,
        messages.clone(),
        start.clone(),
        vec![],
    )
    .await;
    refused(there, "signed, whole record");
    let here = bob_imports(w, &old.direct, &old.chat, messages, start, vec![]).await;
    assert!(here.is_ok(), "in its own chat it is Ann's: {here:?}");
}

struct Late {
    records: Vec<Record>,
    start: Start,
    zomes: Vec<String>,
}

/// Ann's laptop reports a bug, she removes it, and it reports another.
async fn late(w: &World, seed: &Seed) -> Late {
    let (laptop, app) = w.device("ann", "laptop-ann", &seed.happ).await;
    let directory = provisioned(&app, "directory").expect("directory");
    let bug = |title: &str| v!({ "kind": "bug", "title": title, "description": "Hm." });
    let call = ("identity", "create_feedback");
    let _: Value = w
        .as_device(&laptop, directory.clone(), call, bug("In time"))
        .await;
    tokio::time::sleep(Duration::from_secs(3)).await;
    let at = Timestamp::now();
    let words = &w.person("ann").words;
    let signature = account::sign_removal(words, &laptop, at.as_micros(), &[]).expect("signed");
    let removal = v!({
        "device": &laptop, "at": at.as_micros(), "keep": super::fill::list(vec![]),
        "signature": rmpv::ext::to_value(signature).expect("value"),
    });
    let _: ActionHash = w
        .on("ann", "directory", ("health", "remove_device"), removal)
        .await;
    let made: Value = w
        .as_device(&laptop, directory.clone(), call, bug("Too late"))
        .await;
    // Its own export leaves the late one out; a changed app takes it all the same.
    let page = v!({ "from": 0, "limit": 200 });
    let export = ("migrate", "export_own");
    let mut all: Export = w.as_device(&laptop, directory.clone(), export, page).await;
    let made = hash(&made["id"]);
    assert!(all.records.iter().all(|r| r.action_address() != &made));
    let any = ("health", "get_heartbeat");
    let record: Option<Record> = w.as_device(&laptop, directory, any, val(&made)).await;
    all.records = vec![record.expect("its own")];
    Late {
        records: all.records,
        start: all.start.expect("a pass"),
        zomes: all.zomes,
    }
}

/// A stranger carries what a removed device wrote: nobody sees the late part.
async fn removed(w: &World, late: &Late) {
    let from = Export {
        zomes: late.zomes.clone(),
        records: Vec::new(),
        start: None,
    };
    let start = Some(late.start.clone());
    let done = bob_imports(w, "directory", &from, late.records.clone(), start, vec![]).await;
    println!("{done:?}");
    let asks = [ask("directory", "identity", "list_feedback", Value::Nil)];
    let seen = everyone(w, &asks, &Names::new()).await;
    for (who, seen) in seen {
        let listed = seen.values().map(ToString::to_string).collect::<String>();
        assert!(!listed.contains("Too late"), "{who} sees {listed}");
        assert!(listed.contains("In time"), "{who} sees {listed}");
        assert_eq!(listed.matches("Links").count(), 1, "{who} sees {listed}");
    }
}

fn refused(done: Result<Vec<ActionHash>, String>, why: &str) {
    let reason = done.expect_err("it must be refused");
    assert!(reason.contains(why), "{reason}");
}

fn hash_of(action: &Action) -> ActionHash {
    ActionHash::with_data_sync(action)
}

async fn sign(w: &World, who: &AgentPubKey, action: &Action) -> Signature {
    who.sign(w.node.conductor.keystore(), action)
        .await
        .expect("sign")
}
