//! Whether each account moves: asleep, busy, or with a chat that can't.

use std::time::Duration;

use holochain::conductor::api::AdminRequest;
use holochain::prelude::*;
use holochain_types::app::AppStatus;

use super::{has_chat, seed, Change};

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

    // What waits keeps the old app on the list, asleep as it was; the mark takes it off.
    let left = seed.after.unfinished_old_apps(&seed.store).await;
    let left = left.expect("apps");
    assert_eq!(left.len(), 1);
    assert!(matches!(left[0].status, AppStatus::Disabled(_)));
    seed.store
        .mark_moved(&old.installed_app_id)
        .await
        .expect("mark");
    let left = seed.after.unfinished_old_apps(&seed.store).await;
    assert!(left.expect("apps").is_empty());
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
    checks.abort();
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
