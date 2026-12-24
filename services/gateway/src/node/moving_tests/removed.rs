//! ADRs 0184 and 0188 together: what a moderator removed stays behind at a reset, and the record that
//! they removed it comes along. All content here is placeholder text.

use holochain::prelude::*;
use rmpv::Value;

use super::fill::{hash, list, v, within, World, NONE, NO_HASH};
use super::whole::{founded, neighbourhood};
use super::*;

const ITEM: &str = "a placeholder that is removed";
const ANSWER: &str = "an answer to it, by somebody else";
const STAYS: &str = "a placeholder that stays";

#[tokio::test(flavor = "multi_thread")]
#[ignore = "takes minutes: scripts/check-scenarios.sh runs it"]
async fn what_moderators_removed_stays_behind() {
    let seed = founded().await;
    let mut w = Box::pin(neighbourhood(&seed)).await;
    Box::pin(removed(&w)).await;
    assert_eq!(takedowns(&w).await, 1);
    assert!(holds(&w, STAYS).await && holds(&w, ITEM).await);

    moved(&seed, &mut w, &seed.after, &seed.next).await;
    let third = seed.dir.join("third.happ");
    let packed = next_version(&std::fs::read(&seed.next).expect("next"), Change::Rules);
    std::fs::write(&third, &packed).expect("write");
    let node = restarted_on(&seed.after, &packed).await;
    moved(&seed, &mut w, &node, &third).await;
    seed.close().await;
}

async fn moved(seed: &Seed, w: &mut World, node: &Node, happ: &Path) {
    let done = Box::pin(node.migrate_hosted(&seed.store, happ))
        .await
        .expect("move");
    println!("{done:?}");
    let public = Box::pin(node.carry_public(happ)).await.expect("carry");
    println!("{public:?}");
    // Nothing waits for it, as it never comes.
    assert_eq!((done.cells.waiting, public.waiting), (0, 0));
    let refused = (done.cells.refused, done.carried.refused, public.refused);
    assert_eq!(refused, (0, 0, 0));
    w.node = node.clone();

    assert!(holds(w, STAYS).await, "the rest comes along");
    assert!(!holds(w, ITEM).await, "not in the new network at all");
    assert_eq!(takedowns(w).await, 1, "who removed what is still listed");
    for person in ["ann", "bob", "cara"] {
        let spaces = ("project", "my_spaces");
        let spaces: Value = w.on(person, "project", spaces, Value::Nil).await;
        let id = spaces[0]["space"].clone();
        assert!(!id.is_nil(), "{person}: {spaces}");
        let all = within(&hash(&id), Value::Nil);
        let said = ("discussion", "list_messages");
        let said: Value = w.on(person, "project", said, all).await;
        let said = said.to_string();
        assert!(said.contains(STAYS) && !said.contains(ITEM), "{said}");
        assert!(said.contains(ANSWER), "answers to it stay: {said}");
    }
}

/// Bob says two things in Ann's project; Cara reports one and Ann, a founder, removes it.
async fn removed(w: &World) {
    let garden = v!({
        "title": "Garden", "description": "Growing food.", "mode": "productive",
        "subtype": "standard", "location_label": "Melbourne", "phase": "Proposal",
        "tags": list(vec![]), "picture": NO_HASH, "cover": NONE,
    });
    let create = ("project", "create_charter");
    let space: ActionHash = w.on("ann", "project", create, garden).await;
    for who in ["bob", "cara"] {
        let join = within(&space, Value::Nil);
        let _: Value = w.on(who, "project", ("project", "join"), join).await;
    }
    let talk = |f| ("discussion", f);
    let mut said = Vec::new();
    for body in [STAYS, ITEM] {
        let post = v!({ "body": body, "reply_to": NO_HASH, "attachments": list(vec![]) });
        let post = within(&space, post);
        let id: ActionHash = w.on("bob", "project", talk("post_message"), post).await;
        said.push(id);
    }
    let up = within(&space, v!({ "message": &said[1], "direction": 1 }));
    let () = w.on("ann", "project", talk("vote_message"), up).await;
    let answer = v!({ "body": ANSWER, "reply_to": &said[1], "attachments": list(vec![]) });
    let answer = within(&space, answer);
    let _: ActionHash = w.on("cara", "project", talk("post_message"), answer).await;
    let report = v!({ "message": &said[1], "reason": "child-abuse", "description": "a test" });
    let report = within(&space, report);
    let told: Value = w
        .on("cara", "project", talk("report_message"), report)
        .await;
    let report = within(&space, &hash(&told["report"]["id"]));
    let after: Value = w.on("ann", "project", talk("remove_item"), report).await;
    assert_eq!(after["state"].as_str(), Some("removed"), "{after}");
}

async fn takedowns(w: &World) -> usize {
    let list = ("identity", "takedowns");
    let list: Vec<Value> = w.on("cara", "directory", list, Value::Nil).await;
    list.len()
}

/// Whether Bob's copy of the commons has `text` anywhere.
async fn holds(w: &World, text: &str) -> bool {
    let bob = w.person("bob");
    let cell = w.cell(bob, "project").await.expect("the commons");
    let conductor = w.node.conductor.clone();
    let all = conductor.dump_full_cell_state(&cell, None, None).await;
    let all = holochain::prelude::encode(&all.expect("its records")).expect("bytes");
    all.windows(text.len()).any(|part| part == text.as_bytes())
}
