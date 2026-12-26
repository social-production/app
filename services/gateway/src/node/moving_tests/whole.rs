//! ADR 0188, end to end: a neighbourhood with one of every kind of record moves to a network with
//! other hashes, and then again, and everybody sees what they saw before.

use std::collections::BTreeMap;

use holochain::prelude::*;
use rmpv::Value;

use super::commons::{projects, Things};
use super::directory::directory;
use super::fill::{list, v, within, Person, World};
use super::private::private;
use super::questions::questions;
use super::see::{differences, everyone, names, timed, Ask, Names};
use super::*;

const PEOPLE: [(&str, u8); 3] = [("ann", 1), ("bob", 2), ("cara", 3)];

/// This version with these three as its founders, so they may do everything from the start.
fn with_founders() -> Vec<u8> {
    let founders: Vec<serde_json::Value> = PEOPLE
        .iter()
        .map(|(name, words)| {
            let key = account::key_of(&[*words; 32]).expect("key");
            serde_json::json!({ "name": name, "agent": AgentPubKeyB64::from(key).to_string() })
        })
        .collect();
    let packed = std::fs::read(this_happ()).expect("run scripts/build-happ.sh first");
    changed(&packed, |id, dna, _| {
        let DnaManifest::V0(m) = dna;
        if id.contains("directory") {
            let properties = serde_json::json!({ "kind": "directory", "founders": founders });
            m.integrity.properties = Some(serde_json::from_value(properties).expect("properties"));
        }
    })
}

pub async fn founded() -> Seed {
    seed_with(with_founders(), Change::Rules).await
}

pub async fn neighbourhood(seed: &Seed) -> World {
    let mut people = Vec::new();
    for (name, words) in PEOPLE {
        let (key, app) = Box::pin(seed.person(words, 0)).await;
        people.push(Person {
            name,
            words: [words; 32],
            key,
            agent: app.agent_pub_key,
        });
    }
    let w = World {
        node: seed.before.clone(),
        people,
    };
    // Opening the app makes their letterbox known, which invitations are sealed to.
    for (name, _) in PEOPLE {
        let devices = ("health", "my_devices");
        let _: Value = w.on(name, "directory", devices, Value::Nil).await;
    }
    w
}

/// Ann's laptop, which is never seen again after the update, and a phone of Cara's that is stolen:
/// what it writes after she removed it counts for nobody.
async fn devices(w: &World, seed: &Seed, things: &Things) {
    let space = &things.project;
    let post = |body: &str| {
        let post =
            v!({ "body": body, "reply_to": None::<&ActionHash>, "attachments": list(vec![]) });
        within(space, post)
    };
    let talk = ("discussion", "post_message");
    let (laptop, app) = w.device("ann", "laptop-ann", &seed.happ).await;
    let commons = provisioned(&app, "project").expect("commons");
    let _: ActionHash = w
        .as_device(&laptop, commons, talk, post("From my laptop"))
        .await;
    let vote = v!({ "id": &things.bug, "direction": "up" });
    let directory = provisioned(&app, "directory").expect("directory");
    let call = ("identity", "vote_feedback");
    let _: Value = w.as_device(&laptop, directory, call, vote).await;

    let (phone, app) = w.device("cara", "phone-cara", &seed.happ).await;
    let commons = provisioned(&app, "project").expect("commons");
    let _: ActionHash = w
        .as_device(&phone, commons.clone(), talk, post("From my phone"))
        .await;
    let at = Timestamp::now();
    let words = &w.person("cara").words;
    let signature = account::sign_removal(words, &phone, at.as_micros(), &[]).expect("signed");
    let removal = v!({
        "device": &phone, "at": at.as_micros(), "keep": list(vec![]),
        "signature": rmpv::ext::to_value(signature).expect("value"),
    });
    tokio::time::sleep(Duration::from_secs(3)).await;
    for network in ["directory", "project"] {
        let call = ("health", "remove_device");
        let _: ActionHash = w.on("cara", network, call, removal.clone()).await;
    }
    let _: ActionHash = w.as_device(&phone, commons, talk, post("Stolen!")).await;
}

/// Start on the next version, as the seed does: hosted accounts, then everything public.
async fn restart(seed: &Seed, w: &mut World, node: &Node, happ: &Path) {
    let done = Box::pin(node.migrate_hosted(&seed.store, happ))
        .await
        .expect("move");
    println!("{done:?}");
    let public = Box::pin(node.carry_public(happ)).await.expect("carry");
    println!("{public:?}");
    // The accounts moved their own already: a second copy would show that nobody looked.
    assert_eq!(public.moved, 0, "{public:?}");
    assert_eq!(
        (done.cells.waiting, done.cells.refused),
        (0, 0),
        "{:?}",
        done.cells.why
    );
    assert_eq!(
        (done.carried.waiting, done.carried.refused),
        (0, 0),
        "{:?}",
        done.carried.why
    );
    assert_eq!((public.waiting, public.refused), (0, 0), "{:?}", public.why);
    w.node = node.clone();
}

/// Everything the neighbourhood wrote, and the questions about it.
async fn filled(w: &World, seed: &Seed) -> Vec<Ask> {
    let (bug, body) = Box::pin(directory(w)).await;
    let things = Box::pin(projects(w, bug, &body)).await;
    let (private, messages) = Box::pin(private(w)).await;
    Box::pin(devices(w, seed, &things)).await;
    questions(w, &things, &private, &messages)
}

/// How long the reads behind the pages take, before and after a move. A measurement, not a check;
/// `SP_TEST_HAPP` measures another build of the zomes (one from before ADR 0188 can't be moved).
/// `cargo test -p gateway --lib how_long -- --ignored --nocapture`
#[tokio::test(flavor = "multi_thread")]
#[ignore = "a measurement, not a check"]
async fn how_long_reads_take() {
    let seed = founded().await;
    let mut w = Box::pin(neighbourhood(&seed)).await;
    let asks = Box::pin(filled(&w, &seed)).await;
    let was = Box::pin(everyone(&w, &asks, &Names::new())).await;
    timed(&w, &asks, &Names::new(), "before").await;
    if std::env::var("SP_TEST_HAPP").is_err() {
        Box::pin(restart(&seed, &mut w, &seed.after, &seed.next)).await;
        let names = names(&w, &was).await;
        Box::pin(everyone(&w, &asks, &names)).await;
        timed(&w, &asks, &names, "after").await;
    }
    seed.close().await;
}

#[tokio::test(flavor = "multi_thread")]
#[ignore = "takes minutes: scripts/check-scenarios.sh runs it"]
async fn everybody_sees_the_same_after_one_move_and_after_two() {
    let seed = founded().await;
    let mut w = Box::pin(neighbourhood(&seed)).await;
    Box::pin(w.node.archivist_app(&seed.happ))
        .await
        .expect("the archivist");
    let asks = Box::pin(filled(&w, &seed)).await;
    let was = Box::pin(everyone(&w, &asks, &Names::new())).await;
    for (person, seen) in &was {
        for (ask, answer) in seen {
            let refused = answer.as_str().is_some_and(|a| a.starts_with("refused"));
            assert!(!refused, "{person}: {ask}: {answer}");
        }
    }
    let said = |text: &str| was["bob"].values().any(|v| v.to_string().contains(text));
    assert!(said("From my laptop") && said("From my phone") && !said("Stolen!"));

    Box::pin(restart(&seed, &mut w, &seed.after, &seed.next)).await;
    Box::pin(same(&w, &asks, &was, "once")).await;

    let third = seed.dir.join("third.happ");
    let packed = next_version(&std::fs::read(&seed.next).expect("next"), Change::Rules);
    std::fs::write(&third, &packed).expect("write");
    let node = restarted_on(&seed.after, &packed).await;
    Box::pin(restart(&seed, &mut w, &node, &third)).await;
    Box::pin(same(&w, &asks, &was, "twice")).await;
    seed.close().await;
}

async fn same(w: &World, asks: &[Ask], was: &BTreeMap<String, super::see::Seen>, moved: &str) {
    let names = names(w, was).await;
    let is = Box::pin(everyone(w, asks, &names)).await;
    let different = differences(was, &is, &names);
    assert!(
        different.is_empty(),
        "moved {moved}:\n{}",
        different.join("\n")
    );
}
