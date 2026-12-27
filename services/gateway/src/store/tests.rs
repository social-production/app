//! The seed's own records of who signs in how.

use super::Store;

/// ADR 0133: forgetting a deactivated account removes its every sign-in record and touches
/// nobody else's.
#[tokio::test]
async fn forgetting_a_person_removes_only_their_records() {
    let dir = std::env::temp_dir().join(format!("store-forget-{}", std::process::id()));
    let store = Store::open(&dir).await.expect("open");
    // The push service keeps its table in the same database (ADR 0108).
    sqlx::query("create table if not exists push_subscriptions (endpoint text, agent text)")
        .execute(store.pool())
        .await
        .expect("push table");
    // So does the push relay (ADR 0150), which names people without the key's first letter.
    let origin = "https://example.org";
    push::relay::Relay::open(store.pool().clone(), origin, None, None)
        .await
        .expect("relay");
    for person in ["gone", "stays"] {
        sqlx::query("insert into relay_devices values (?, 'phone', 'android', 'token', 1)")
            .bind(person)
            .execute(store.pool())
            .await
            .expect("relay row");
    }
    for agent in ["ugone", "ustays"] {
        store.upsert_person(agent).await.expect("person");
        store
            .save_passkey(&format!("cred-{agent}"), agent, "{}")
            .await
            .expect("passkey");
        store
            .save_signing_key(&format!("key-{agent}"), agent, b"secret", "Firefox")
            .await
            .expect("device key");
        sqlx::query("insert into push_subscriptions (endpoint, agent) values (?, ?)")
            .bind(format!("https://push/{agent}"))
            .bind(agent)
            .execute(store.pool())
            .await
            .expect("push row");
    }
    store.forget_person("ugone").await.expect("forget");
    assert!(!store.person_exists("ugone").await.expect("query"));
    assert!(store.person_exists("ustays").await.expect("query"));
    assert!(store.passkey("cred-ugone").await.expect("query").is_none());
    assert!(store.passkey("cred-ustays").await.expect("query").is_some());
    assert!(store
        .agent_for_signing_key("key-ugone")
        .await
        .expect("q")
        .is_none());
    let pushes: i64 = sqlx::query_scalar("select count(*) from push_subscriptions")
        .fetch_one(store.pool())
        .await
        .expect("count");
    assert_eq!(pushes, 1);
    let phones: Vec<String> = sqlx::query_scalar("select person from relay_devices")
        .fetch_all(store.pool())
        .await
        .expect("phones");
    assert_eq!(phones, ["stays"]);
    std::fs::remove_dir_all(&dir).ok();
}
