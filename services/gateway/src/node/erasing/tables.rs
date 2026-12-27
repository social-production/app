//! The rows of a removed item (ADR 0184): out of Holochain's `Entry` table, into ours, and back.

use holochain::prelude::*;
use sqlx::{Pool, Sqlite, SqliteConnection};

/// Our two tables: the content held back, and which removals hold it (two can share a record: a
/// comment, and later its whole space).
pub(super) async fn prepare(pool: &Pool<Sqlite>) -> sqlx::Result<()> {
    sqlx::query(
        "CREATE TABLE IF NOT EXISTS SpHeld (hash BLOB PRIMARY KEY, blob BLOB, held_at INTEGER NOT NULL)",
    )
    .execute(pool)
    .await?;
    sqlx::query(
        "CREATE TABLE IF NOT EXISTS SpHeldFor (takedown BLOB NOT NULL, hash BLOB NOT NULL, PRIMARY KEY (takedown, hash))",
    )
    .execute(pool)
    .await?;
    Ok(())
}

/// Take `entries` out of use for `takedown`, and with them everything it held before that
/// another node has sent us again since. Freed pages are overwritten.
pub(super) async fn hold(
    pool: &Pool<Sqlite>,
    takedown: &[u8],
    entries: &[EntryHash],
) -> sqlx::Result<u64> {
    let mut conn = pool.acquire().await?;
    sqlx::query("PRAGMA secure_delete = ON")
        .execute(&mut *conn)
        .await?;
    let mut tx = sqlx::Connection::begin(&mut *conn).await?;
    for entry in entries {
        sqlx::query("INSERT OR IGNORE INTO SpHeldFor (takedown, hash) VALUES (?, ?)")
            .bind(takedown)
            .bind(entry.get_raw_36())
            .execute(&mut *tx)
            .await?;
    }
    sqlx::query(
        "INSERT OR IGNORE INTO SpHeld (hash, blob, held_at)
         SELECT Entry.hash, Entry.blob, ? FROM Entry
         JOIN SpHeldFor ON SpHeldFor.hash = Entry.hash WHERE SpHeldFor.takedown = ?",
    )
    .bind(Timestamp::now().as_micros())
    .bind(takedown)
    .execute(&mut *tx)
    .await?;
    let out = sqlx::query(
        "DELETE FROM Entry WHERE hash IN (SELECT hash FROM SpHeldFor WHERE takedown = ?)",
    )
    .bind(takedown)
    .execute(&mut *tx)
    .await?
    .rows_affected();
    tx.commit().await?;
    if out > 0 {
        checkpoint(&mut conn).await;
    }
    Ok(out)
}

/// Put back what only `takedown` held.
pub(super) async fn give_back(pool: &Pool<Sqlite>, takedown: &[u8]) -> sqlx::Result<()> {
    let mut tx = pool.begin().await?;
    let only = "SELECT hash FROM SpHeldFor WHERE takedown = ?1
                AND hash NOT IN (SELECT hash FROM SpHeldFor WHERE takedown != ?1)";
    let restore = format!(
        "INSERT OR IGNORE INTO Entry (hash, blob)
         SELECT hash, blob FROM SpHeld WHERE blob IS NOT NULL AND hash IN ({only})"
    );
    let clear = format!("DELETE FROM SpHeld WHERE hash IN ({only})");
    for query in [
        restore,
        clear,
        "DELETE FROM SpHeldFor WHERE takedown = ?1".into(),
    ] {
        sqlx::query(sqlx::AssertSqlSafe(query))
            .bind(takedown)
            .execute(&mut *tx)
            .await?;
    }
    tx.commit().await
}

/// Erase what has been held since `before`. Its hash stays, so a copy sent to us again goes too.
pub(super) async fn forget(pool: &Pool<Sqlite>, before: i64) -> sqlx::Result<()> {
    let mut conn = pool.acquire().await?;
    sqlx::query("PRAGMA secure_delete = ON")
        .execute(&mut *conn)
        .await?;
    let done = sqlx::query("UPDATE SpHeld SET blob = NULL WHERE blob IS NOT NULL AND held_at < ?")
        .bind(before)
        .execute(&mut *conn)
        .await?;
    if done.rows_affected() > 0 {
        checkpoint(&mut conn).await;
    }
    Ok(())
}

/// Empty the write-ahead log, which still has the old pages. Busy readers can put it off; the
/// next time something is held or erased tries again.
async fn checkpoint(conn: &mut SqliteConnection) {
    if let Err(e) = sqlx::query("PRAGMA wal_checkpoint(TRUNCATE)")
        .execute(conn)
        .await
    {
        tracing::warn!(error = %e, "the removed content's log pages wait for the next checkpoint");
    }
}

#[cfg(test)]
mod tests {
    use std::sync::Arc;

    use holochain_data::kind::Dht;
    use holochain_data::HolochainDataConfig;

    use super::*;

    async fn database() -> Pool<Sqlite> {
        let dir = std::env::temp_dir().join(format!("sp-erase-{}", uuid::Uuid::new_v4()));
        std::fs::create_dir_all(&dir).expect("a folder");
        let dna = DnaHash::from_raw_36(vec![9; 36]);
        let id = Dht::new(Arc::new(dna));
        let db = holochain_data::open_db(&dir, id, HolochainDataConfig::new())
            .await
            .expect("Holochain's own schema");
        prepare(db.pool()).await.expect("our tables");
        for n in [1_u8, 2, 3] {
            put(db.pool(), n).await;
        }
        db.pool().clone()
    }

    async fn put(pool: &Pool<Sqlite>, n: u8) {
        sqlx::query("INSERT OR IGNORE INTO Entry (hash, blob) VALUES (?, ?)")
            .bind(entry(n).get_raw_36())
            .bind(vec![n; 4])
            .execute(pool)
            .await
            .expect("a row");
    }

    fn entry(n: u8) -> EntryHash {
        EntryHash::from_raw_36(vec![n; 36])
    }

    async fn served(pool: &Pool<Sqlite>) -> Vec<u8> {
        let rows: Vec<(Vec<u8>,)> = sqlx::query_as("SELECT blob FROM Entry ORDER BY hash")
            .fetch_all(pool)
            .await
            .expect("rows");
        rows.into_iter().map(|(b,)| b[0]).collect()
    }

    #[tokio::test]
    async fn removed_content_goes_and_a_put_back_returns_it() {
        let db = database().await;
        assert_eq!(hold(&db, b"a", &[entry(1), entry(2)]).await.expect("ok"), 2);
        assert_eq!(served(&db).await, [3]);
        // Another node sends one again: the next round takes it out, even unnamed.
        put(&db, 1).await;
        assert_eq!(hold(&db, b"a", &[]).await.expect("ok"), 1);
        assert_eq!(served(&db).await, [3]);
        give_back(&db, b"a").await.expect("ok");
        assert_eq!(served(&db).await, [1, 2, 3]);
        // Nothing is held any more.
        assert_eq!(hold(&db, b"a", &[]).await.expect("ok"), 0);
    }

    #[tokio::test]
    async fn what_two_removals_share_stays_held() {
        let db = database().await;
        hold(&db, b"comment", &[entry(1)]).await.expect("ok");
        hold(&db, b"space", &[entry(1), entry(2)])
            .await
            .expect("ok");
        give_back(&db, b"space").await.expect("ok");
        assert_eq!(served(&db).await, [2, 3], "the comment is still removed");
        give_back(&db, b"comment").await.expect("ok");
        assert_eq!(served(&db).await, [1, 2, 3]);
    }

    #[tokio::test]
    async fn after_the_wait_it_is_gone_for_good() {
        let db = database().await;
        hold(&db, b"a", &[entry(1)]).await.expect("ok");
        forget(&db, 0).await.expect("too soon");
        let left = "SELECT count(*) FROM SpHeld WHERE blob IS NOT NULL";
        let count = || async { sqlx::query_scalar::<_, i64>(left).fetch_one(&db).await };
        assert_eq!(count().await.expect("ok"), 1);
        forget(&db, i64::MAX).await.expect("ok");
        assert_eq!(count().await.expect("ok"), 0);
        put(&db, 1).await;
        hold(&db, b"a", &[]).await.expect("ok");
        assert_eq!(served(&db).await, [2, 3], "a copy sent again goes too");
        give_back(&db, b"a").await.expect("ok");
        assert_eq!(
            served(&db).await,
            [2, 3],
            "and nothing is left to put back here"
        );
    }
}
