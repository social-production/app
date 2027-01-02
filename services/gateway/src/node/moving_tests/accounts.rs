//! Whether each account moves: asleep, busy, or with a chat that can't.

use std::time::Duration;

use holochain::prelude::*;
use holochain_types::app::AppStatus;

use super::{has_chat, provisioned, seed, Change};

#[tokio::test(flavor = "multi_thread")]
async fn a_sleeping_account_moves_and_stays_the_same_person() {
    let seed = seed(Change::Rules).await;
    let (ann, old) = Box::pin(seed.person(1, 2)).await;
    let chat = seed.chat(&ann, &old).await;
    tokio::time::sleep(Duration::from_secs(2)).await;
    let slept = Box::pin(seed.before.sleep_idle(&seed.store, 0)).await;
    assert_eq!(slept.expect("sleep"), 1, "Ann closed her page");

    let done = Box::pin(seed.after.migrate_hosted(&seed.store, &seed.next))
        .await
        .expect("move");
    println!("{done:?}");
    assert_eq!(done.accounts, 1, "a sleeping account moves too");
    let new = seed.moved_app(&ann).await;
    assert_eq!(new.agent_pub_key, old.agent_pub_key, "the same device");
    let person: AgentPubKey = seed
        .health(&seed.after, &new, "person_of", new.agent_pub_key.clone())
        .await;
    assert_eq!(person, ann, "its pass came along");
    assert!(has_chat(&new, &chat), "and her own chat");
    let notes: Vec<ActionHash> = seed.health(&seed.after, &new, "list_heartbeats", ()).await;
    assert_eq!(notes.len(), 2, "her notes moved");

    // Nothing waits, so the old app is off the list, and stopped as it was before.
    assert_eq!((done.finished, done.cells.waiting), (1, 0), "{done:?}");
    let left = seed.after.unfinished_old_apps(&seed.store).await;
    assert!(left.expect("apps").is_empty());
    let kept = seed.after.find_app(&old.installed_app_id).await;
    let kept = kept.expect("apps").expect("its data stays for a while");
    assert!(matches!(kept.status, AppStatus::Disabled(_)));
    seed.close().await;
}

#[tokio::test(flavor = "multi_thread")]
async fn nobody_falls_asleep_while_their_records_move() {
    let seed = seed(Change::Rules).await;
    let (ann, _) = Box::pin(seed.person(1, 60)).await;
    tokio::time::sleep(Duration::from_secs(2)).await;
    // The minute's check for idle accounts, all the time.
    let (node, store) = (seed.after.clone(), seed.store.clone());
    let checks = tokio::spawn(async move {
        loop {
            let _ = Box::pin(node.sleep_idle(&store, 0)).await;
            tokio::time::sleep(Duration::from_millis(20)).await;
        }
    });
    let done = Box::pin(seed.after.migrate_hosted(&seed.store, &seed.next))
        .await
        .expect("move");
    // Not halfway through putting her to sleep: her cells would be stopped and her app still on.
    let between_checks = crate::node::sleeping::STAY_AWAKE.lock().await;
    checks.abort();
    drop(between_checks);
    println!("{done:?}");
    assert_eq!(done.cells.refused, 0, "asleep, her app refuses its records");
    let new = Box::pin(
        seed.after
            .enable(&seed.moved_app(&ann).await.installed_app_id),
    )
    .await
    .expect("awake");
    let notes: Vec<ActionHash> = seed.health(&seed.after, &new, "list_heartbeats", ()).await;
    assert_eq!(notes.len(), 60);
    seed.close().await;
}

/// `scripts/check-dna-hashes.sh` refuses a reset like this one: its chats would be the same
/// networks as before, which the old app is still in.
#[tokio::test(flavor = "multi_thread")]
async fn a_chat_that_cannot_move_waits_and_the_rest_moves() {
    let seed = seed(Change::SeedOnly).await;
    let (ann, old) = Box::pin(seed.person(1, 2)).await;
    let chat = seed.chat(&ann, &old).await;
    let done = Box::pin(seed.after.migrate_hosted(&seed.store, &seed.next))
        .await
        .expect("move");
    println!("{done:?}");
    assert!(done.cells.moved > 0, "the rest moved: {done:?}");
    assert_eq!(done.finished, 0, "so the old app is kept");
    assert!(!has_chat(&seed.moved_app(&ann).await, &chat));
    seed.close().await;
}

/// ADR 0197: another device deleted a chat, and this one still had its copy when the reset came.
#[tokio::test(flavor = "multi_thread")]
async fn a_deleted_chat_stays_behind() {
    let seed = seed(Change::Rules).await;
    let (ann, old) = Box::pin(seed.person(1, 0)).await;
    let chat = seed.chat(&ann, &old).await;
    let inbox = provisioned(&old, "conversation").expect("inbox");
    let (me, gone) = (&old.agent_pub_key, vec![chat.clone()]);
    let () = seed
        .before
        .call(me, inbox, "messages", "delete_chats", gone)
        .await
        .expect("the note her devices act on");
    let done = Box::pin(seed.after.migrate_hosted(&seed.store, &seed.next))
        .await
        .expect("move");
    assert_eq!((done.finished, done.cells.waiting), (1, 0), "{done:?}");
    let new = seed.moved_app(&ann).await;
    assert!(!has_chat(&new, &chat), "it came back");
    let new = Box::pin(seed.after.enable(&new.installed_app_id))
        .await
        .expect("awake");
    let inbox = provisioned(&new, "conversation").expect("inbox");
    let still: Vec<serde_json::Value> = seed
        .after
        .call(me, inbox, "messages", "deleted_chats", ())
        .await
        .expect("notes");
    assert_eq!(still[0]["seed"], chat, "the note came along");
    seed.close().await;
}
