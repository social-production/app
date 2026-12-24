//! ADR 0188, end to end: a neighbourhood with one of every kind of record moves to a network with
//! other hashes, and then again, and everybody sees what they saw before.

use std::collections::BTreeMap;

use holochain::prelude::*;
use rmpv::Value;

use super::fill::{ask, clone_seed, list, v, val, within, Person, World};
use super::records::{chat, directory, projects, Things};
use super::see::{differences, everyone, names, Ask, Names};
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

/// A direct chat, a group whose co-manager brings someone in, and a private event.
struct Private {
    direct: String,
    group: String,
    event: String,
}

async fn private(w: &World) -> (Private, Vec<ActionHash>) {
    let ann = w.key("ann").clone();
    let all = Private {
        direct: clone_seed(&ann, "direct"),
        group: clone_seed(&ann, "group"),
        event: clone_seed(&ann, "private"),
    };
    let mut messages = Vec::new();
    for (seed, title) in [(&all.direct, None), (&all.group, Some("Seeds"))] {
        w.join("ann", "conversation", seed).await;
        let start = v!({ "members": vec![w.key("bob")], "title": title });
        let () = w.on("ann", seed, ("messages", "start_chat"), start).await;
        invite(w, "ann", "bob", seed).await;
        w.join("bob", "conversation", seed).await;
        messages.extend(chat(w, seed, title.is_some()).await);
    }
    let manager = v!({ "agent": w.key("bob"), "on": true });
    let () = w
        .on("ann", &all.group, ("messages", "set_manager"), manager)
        .await;
    let () = w
        .on(
            "bob",
            &all.group,
            ("messages", "add_member"),
            val(w.key("cara")),
        )
        .await;
    invite(w, "bob", "cara", &all.group).await;
    w.join("cara", "conversation", &all.group).await;
    let hello =
        v!({ "body": "Hello all", "reply_to": None::<&ActionHash>, "attachments": list(vec![]) });
    messages.push(
        w.on("cara", &all.group, ("messages", "post_message"), hello)
            .await,
    );

    w.join("ann", "project", &all.event).await;
    let party = v!({
        "title": "Ann's birthday", "description": "Cake.", "mode": "event", "subtype": "standard",
        "location_label": "Ann's", "phase": "Proposal", "tags": list(vec![]),
    });
    let _: ActionHash = w
        .on("ann", &all.event, ("project", "create_charter"), party)
        .await;
    let to = v!({ "to": w.key("bob"), "seed": all.event.as_str(), "proof": Value::Nil });
    let () = w
        .on("ann", "conversation", ("messages", "send_invite"), to)
        .await;
    w.join("bob", "project", &all.event).await;
    let _: Value = w
        .on(
            "bob",
            &all.event,
            ("project", "join"),
            v!({ "input": Value::Nil }),
        )
        .await;
    let post = v!({ "body": "I'll bring candles", "reply_to": None::<&ActionHash>, "attachments": list(vec![]) });
    let post = v!({ "input": post });
    let _: ActionHash = w
        .on("bob", &all.event, ("discussion", "post_message"), post)
        .await;
    let declined = clone_seed(w.key("bob"), "private");
    let () = w
        .on(
            "cara",
            "conversation",
            ("messages", "decline_invite"),
            val(declined),
        )
        .await;
    (all, messages)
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

/// What the app does to bring somebody in: an admission, sealed to their inbox.
pub async fn invite(w: &World, who: &str, whom: &str, seed: &str) {
    let whom = val(w.key(whom));
    let proof: Value = w.on(who, seed, ("messages", "admit"), whom.clone()).await;
    let to = v!({ "to": whom, "seed": seed, "proof": proof });
    let () = w
        .on(who, "conversation", ("messages", "send_invite"), to)
        .await;
}

fn questions(w: &World, t: &Things, p: &Private, messages: &[ActionHash]) -> Vec<Ask> {
    let nil = || Value::Nil;
    let keys: Vec<&AgentPubKey> = w.people.iter().map(|p| &p.key).collect();
    let mut out = Vec::new();
    for f in [
        "list_people",
        "follow_requests",
        "list_feedback",
        "get_board",
        "list_projects",
        "my_blocks",
        "my_bot_review_notices",
        "founders",
        "project_allowance",
    ] {
        out.push(ask("directory", "identity", f, nil()));
    }
    for f in [
        "get_profile",
        "get_standing",
        "follow_view",
        "get_cover",
        "comments_of",
        "get_bot_review",
        "is_moderator",
    ] {
        out.extend(keys.iter().map(|k| ask("directory", "identity", f, *k)));
    }
    out.push(ask("directory", "identity", "get_people", keys.clone()));
    out.push(ask("directory", "identity", "privacy_of", keys));
    out.push(ask(
        "directory",
        "identity",
        "list_feedback_comments",
        &t.bug,
    ));
    out.push(ask("directory", "holding", "list_holding", nil()));
    out.push(ask("directory", "relays", "list_relays", nil()));
    out.push(ask("conversation", "messages", "inbox", nil()));
    out.push(ask("conversation", "messages", "declined_invites", nil()));
    for f in ["my_spaces", "my_signals"] {
        out.push(ask("project", "project", f, nil()));
    }
    out.push(ask("project", "assets", "my_loans", nil()));
    out.push(ask("project", "discussion", "my_chat_spaces", nil()));
    let of_space = [
        ("project", "get_project"),
        ("project", "my_membership"),
        ("project", "my_organizer_role"),
        ("project", "scope_items"),
        ("governance", "list_proposals"),
        ("governance", "list_plans"),
        ("governance", "list_values"),
        ("governance", "asset_decisions"),
        ("activities", "list_activities"),
        ("activities", "list_availability_rules"),
        ("discussion", "list_messages"),
    ];
    for (zome, f) in of_space {
        for space in [&t.project, &t.service] {
            out.push(ask("project", zome, f, within(space, nil())));
        }
        out.push(ask(&p.event, zome, f, v!({ "input": nil() })));
    }
    let hashes: Vec<&ActionHash> = t.messages.iter().collect();
    for f in ["message_votes", "message_moderation"] {
        out.push(ask(
            "project",
            "discussion",
            f,
            within(&t.project, hashes.clone()),
        ));
    }
    for chat in [&p.direct, &p.group] {
        for f in [
            "list_messages",
            "summary",
            "pins",
            "peer_read_at",
            "service_requests",
        ] {
            out.push(ask(chat, "messages", f, nil()));
        }
        let all: Vec<&ActionHash> = messages.iter().collect();
        out.push(ask(chat, "messages", "message_moderation", all));
    }
    out
}

/// Start on the next version, as the seed does: hosted accounts, then everything public.
async fn restart(seed: &Seed, w: &mut World, node: &Node, happ: &Path) {
    let done = Box::pin(node.migrate_hosted(&seed.store, happ))
        .await
        .expect("move");
    println!("{done:?}");
    let public = Box::pin(node.carry_public(happ)).await.expect("carry");
    println!("{public:?}");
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

#[tokio::test(flavor = "multi_thread")]
async fn everybody_sees_the_same_after_one_move_and_after_two() {
    let seed = founded().await;
    let mut w = Box::pin(neighbourhood(&seed)).await;
    Box::pin(w.node.archivist_app(&seed.happ))
        .await
        .expect("the archivist");
    let (bug, body) = Box::pin(directory(&w)).await;
    let things = Box::pin(projects(&w, bug, &body)).await;
    let (private, messages) = Box::pin(private(&w)).await;
    Box::pin(devices(&w, &seed, &things)).await;
    let asks = questions(&w, &things, &private, &messages);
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
