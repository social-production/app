//! ADR 0198: from a release whose records can't move yet (before ADR 0188) to this one. Everybody is
//! still signed in as the same person with their name, and going back finds everything as it was.

use holochain::prelude::*;
use holochain_types::app::AppStatus;
use rmpv::Value;

use super::fill::v;
use super::*;

async fn profile(node: &Node, app: &AppInfo, person: &AgentPubKey) -> Option<String> {
    let directory = provisioned(app, "directory").expect("directory");
    let me = &app.agent_pub_key;
    let found: Option<Value> = node
        .call(me, directory, "identity", "get_profile", person.clone())
        .await
        .expect("profile");
    found.map(|p| p["name"].as_str().expect("a name").to_string())
}

async fn named(node: &Node, app: &AppInfo, name: &str) {
    let directory = provisioned(app, "directory").expect("directory");
    let it = v!({ "name": name, "bio": "", "home_area": "Melbourne", "avatar": rmpv::Value::Nil });
    let _: ActionHash = node
        .call(&app.agent_pub_key, directory, "identity", "set_profile", it)
        .await
        .expect("named");
}

#[tokio::test(flavor = "multi_thread")]
#[ignore = "needs the hApp of a release before ADR 0188: SP_OLD_HAPP=<file>"]
async fn everybody_is_still_signed_in_after_the_reset() {
    let old = std::env::var("SP_OLD_HAPP").expect("SP_OLD_HAPP");
    let old = std::fs::read(old).expect("the old hApp");
    let new = std::fs::read(this_happ()).expect("run scripts/build-happ.sh first");
    let seed = Box::pin(seed_between(old, new)).await;
    let (ann, was) = Box::pin(seed.person(1, 1)).await;
    let (bob, his) = Box::pin(seed.person(2, 0)).await;
    named(&seed.before, &was, "ann").await;
    named(&seed.before, &his, "bob").await;
    let closing = provisioned(&his, "directory").expect("directory");
    let me = &his.agent_pub_key;
    let _: Timestamp = seed
        .before
        .call(me, closing, "identity", "deactivate_account", ())
        .await
        .expect("bob closes his account");
    tokio::time::sleep(Duration::from_secs(2)).await;
    let slept = Box::pin(seed.before.sleep_idle(&seed.store, 0)).await;
    assert!(slept.expect("sleep") >= 1, "Ann closed her page");

    // The start brings nobody, so that accounts nobody uses don't come back empty.
    let start = Box::pin(seed.after.migrate_hosted(&seed.store, &seed.next));
    println!("{:?}", start.await.expect("start"));
    let id = app_id(&ann, &seed.after.happ_version);
    assert!(seed.after.find_app(&id).await.expect("apps").is_none());

    // Ann's page asks (a passkey, or a session that goes on): no words.
    let hers = Box::pin(seed.after.ensure_hosted(&ann, &seed.next, None))
        .await
        .expect("still signed in");
    assert_eq!(hers.agent_pub_key, was.agent_pub_key, "the same device");
    let who = hers.agent_pub_key.clone();
    let person: AgentPubKey = seed.health(&seed.after, &hers, "person_of", who).await;
    assert_eq!(person, ann, "the same person");
    let name = profile(&seed.after, &hers, &ann).await;
    assert_eq!(name.as_deref(), Some("ann"));
    let notes: Vec<ActionHash> = seed.health(&seed.after, &hers, "list_heartbeats", ()).await;
    assert!(notes.is_empty(), "what she wrote stayed behind");

    // Bob closed his account: it doesn't open by itself.
    let his = Box::pin(seed.after.ensure_hosted(&bob, &seed.next, None)).await;
    assert!(his.is_err());

    // Going back: her old app is there, asleep, with all of it.
    let kept = seed.before.find_app(&was.installed_app_id).await;
    let kept = kept.expect("apps").expect("kept for 30 days");
    assert!(matches!(kept.status, AppStatus::Disabled(_)));
    let again = Box::pin(seed.before.enable(&was.installed_app_id)).await;
    let again = again.expect("awake");
    let notes: Vec<ActionHash> = seed
        .health(&seed.before, &again, "list_heartbeats", ())
        .await;
    assert_eq!(notes.len(), 1);
    seed.close().await;
}
