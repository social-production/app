//! ADRs 0184 and 0188 together: what a moderator removed stays behind at a reset, and the record that
//! they removed it comes along. All content here is placeholder text.

use holochain::prelude::*;
use rmpv::Value;

use super::fill::{hash, list, v, within, World, NONE, NO_HASH};
use super::whole::{founded, neighbourhood};
use super::*;

const ITEM: &str = "a placeholder that is removed";
const STAYS: &str = "a placeholder that stays";

#[tokio::test(flavor = "multi_thread")]
#[ignore = "takes minutes: scripts/check-scenarios.sh runs it"]
async fn what_moderators_removed_stays_behind() {
    let seed = founded().await;
    let mut w = Box::pin(neighbourhood(&seed)).await;
    Box::pin(removed(&w)).await;
    assert_eq!(takedowns(&w).await, 1);
    assert!(holds(&w, STAYS).await && holds(&w, ITEM).await);

    let done = Box::pin(seed.after.migrate_hosted(&seed.store, &seed.next))
        .await
        .expect("move");
    println!("{done:?}");
    let public = Box::pin(seed.after.carry_public(&seed.next))
        .await
        .expect("carry");
    println!("{public:?}");
    let refused = (done.cells.refused, done.carried.refused, public.refused);
    assert_eq!(refused, (0, 0, 0));
    w.node = seed.after.clone();

    assert!(holds(&w, STAYS).await, "the rest comes along");
    assert!(!holds(&w, ITEM).await, "not in the new network at all");
    assert_eq!(takedowns(&w).await, 1, "who removed what is still listed");
    for person in ["ann", "bob", "cara"] {
        let spaces = ("project", "my_spaces");
        let spaces: Value = w.on(person, "project", spaces, Value::Nil).await;
        let id = spaces[0]["id"].clone();
        assert!(!id.is_nil(), "{person}: {spaces}");
        let all = within(&hash(&id), Value::Nil);
        let said = ("discussion", "list_messages");
        let said: Value = w.on(person, "project", said, all).await;
        let said = said.to_string();
        assert!(said.contains(STAYS) && !said.contains(ITEM), "{said}");
    }
    seed.close().await;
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
    let report = v!({ "message": &said[1], "reason": "child-abuse", "description": "a test" });
    let report = within(&space, report);
    let told: Value = w.on("cara", "project", talk("report_message"), report).await;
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
    let all = conductor.dump_full_cell_state(&cell, None).await;
    let all = holochain::prelude::encode(&all.expect("its records")).expect("bytes");
    all.windows(text.len()).any(|part| part == text.as_bytes())
}
