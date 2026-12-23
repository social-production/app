//! The gateway's own small database (`SQLite` on the data volume). It holds only what the
//! gateway needs to host people: which passkeys and device signing keys belong to which
//! hosted agent. No names, emails or passwords; everything else lives in Holochain.

use std::path::Path;

use sqlx::sqlite::{SqliteConnectOptions, SqliteJournalMode, SqlitePool, SqliteSynchronous};
use sqlx::Row;

const SCHEMA: &str = "
create table if not exists persons (
  agent text primary key,
  created_at integer not null,
  last_seen integer not null
);
create table if not exists passkeys (
  cred_id text primary key,
  agent text not null references persons(agent),
  passkey text not null
);
create table if not exists signing_keys (
  signing_key text primary key,
  agent text not null references persons(agent),
  created_at integer not null
);";

#[derive(Clone, Debug)]
pub struct Store {
    pool: SqlitePool,
}

impl Store {
    pub async fn open(data_dir: &Path) -> anyhow::Result<Self> {
        std::fs::create_dir_all(data_dir)?;
        // WAL with synchronous=NORMAL (ADR 0162): Railway's volume takes 6–10 ms per fsync, and
        // the default rollback journal fsyncs several times per write and blocks readers meanwhile.
        let options = SqliteConnectOptions::new()
            .filename(data_dir.join("gateway.sqlite"))
            .create_if_missing(true)
            .journal_mode(SqliteJournalMode::Wal)
            .synchronous(SqliteSynchronous::Normal)
            .busy_timeout(std::time::Duration::from_secs(10));
        let pool = SqlitePool::connect_with(options).await?;
        sqlx::raw_sql(SCHEMA).execute(&pool).await?;
        // M1.1: device secrets. Older databases lack the column; adding it twice fails harmlessly.
        let _ = sqlx::query("alter table signing_keys add column secret_hash text")
            .execute(&pool)
            .await;
        // ADR 0175: a person's browsers in their list of devices.
        for column in ["user_agent text", "seen_at integer"] {
            let add = format!("alter table signing_keys add column {column}");
            let _ = sqlx::query(sqlx::AssertSqlSafe(add)).execute(&pool).await;
        }
        // ADR 0092: an account that moved to a desktop app is retired here.
        let _ = sqlx::query("alter table persons add column retired_at integer")
            .execute(&pool)
            .await;
        Ok(Self { pool })
    }

    /// The database, for the push subscriptions kept beside it (ADR 0108).
    #[must_use]
    pub fn pool(&self) -> &SqlitePool {
        &self.pool
    }

    pub async fn person_exists(&self, agent: &str) -> anyhow::Result<bool> {
        let row = sqlx::query("select 1 from persons where agent = ?")
            .bind(agent)
            .fetch_optional(&self.pool)
            .await?;
        Ok(row.is_some())
    }

    /// Forget a person entirely (ADR 0133: a deactivated browser account past its grace
    /// period): passkeys, device keys, push subscriptions and the person row, in one go.
    pub async fn forget_person(&self, agent: &str) -> anyhow::Result<()> {
        let mut tx = self.pool.begin().await?;
        for statement in [
            "delete from passkeys where agent = ?",
            "delete from signing_keys where agent = ?",
            "delete from push_subscriptions where agent = ?",
            "delete from persons where agent = ?",
        ] {
            sqlx::query(statement).bind(agent).execute(&mut *tx).await?;
        }
        tx.commit().await?;
        Ok(())
    }

    /// Hosted accounts with no open page since `cutoff` (unix seconds), to put to sleep (ADR 0149).
    pub async fn idle_since(&self, cutoff: i64) -> anyhow::Result<Vec<String>> {
        let rows =
            sqlx::query("select agent from persons where retired_at is null and last_seen < ?")
                .bind(cutoff)
                .fetch_all(&self.pool)
                .await?;
        Ok(rows.iter().map(|r| r.get("agent")).collect())
    }

    /// The person's page is open (`/session/alive`): note it so their app stays awake.
    pub async fn touch(&self, agent: &str) -> anyhow::Result<()> {
        sqlx::query("update persons set last_seen = ? where agent = ?")
            .bind(now())
            .bind(agent)
            .execute(&self.pool)
            .await?;
        Ok(())
    }

    pub async fn upsert_person(&self, agent: &str) -> anyhow::Result<()> {
        let now = now();
        sqlx::query(
            "insert into persons (agent, created_at, last_seen) values (?, ?, ?)
             on conflict(agent) do update set last_seen = excluded.last_seen",
        )
        .bind(agent)
        .bind(now)
        .bind(now)
        .execute(&self.pool)
        .await?;
        Ok(())
    }

    pub async fn save_passkey(
        &self,
        cred_id: &str,
        agent: &str,
        passkey: &str,
    ) -> anyhow::Result<()> {
        sqlx::query(
            "insert into passkeys (cred_id, agent, passkey) values (?, ?, ?)
             on conflict(cred_id) do update set passkey = excluded.passkey",
        )
        .bind(cred_id)
        .bind(agent)
        .bind(passkey)
        .execute(&self.pool)
        .await?;
        Ok(())
    }

    /// (agent, passkey json) for a credential id.
    pub async fn passkey(&self, cred_id: &str) -> anyhow::Result<Option<(String, String)>> {
        let row = sqlx::query("select agent, passkey from passkeys where cred_id = ?")
            .bind(cred_id)
            .fetch_optional(&self.pool)
            .await?;
        Ok(row.map(|r| (r.get("agent"), r.get("passkey"))))
    }

    /// Remember a device's signing key and (hashed) device secret for its person.
    pub async fn save_signing_key(
        &self,
        signing_key: &str,
        agent: &str,
        device_secret: &[u8],
        user_agent: &str,
    ) -> anyhow::Result<()> {
        sqlx::query(
            "insert or replace into signing_keys (signing_key, agent, created_at, secret_hash, user_agent)
             values (?, ?, ?, ?, ?)",
        )
        .bind(signing_key)
        .bind(agent)
        .bind(now())
        .bind(secret_hash(device_secret))
        .bind(user_agent)
        .execute(&self.pool)
        .await?;
        Ok(())
    }

    /// The browsers signed in to `agent`, the latest used first.
    pub async fn browsers(&self, agent: &str) -> anyhow::Result<Vec<Browser>> {
        let rows = sqlx::query(
            "select signing_key, coalesce(user_agent, '') as user_agent,
                    coalesce(seen_at, created_at) as seen
             from signing_keys where agent = ? order by seen desc",
        )
        .bind(agent)
        .fetch_all(&self.pool)
        .await?;
        Ok(rows
            .iter()
            .map(|r| Browser {
                key: r.get("signing_key"),
                user_agent: r.get("user_agent"),
                seen: r.get("seen"),
            })
            .collect())
    }

    /// The browser is in use now.
    pub async fn seen_browser(&self, signing_key: &str) -> anyhow::Result<()> {
        sqlx::query("update signing_keys set seen_at = ? where signing_key = ?")
            .bind(now())
            .bind(signing_key)
            .execute(&self.pool)
            .await?;
        Ok(())
    }

    /// Sign one of `agent`'s browsers out.
    pub async fn forget_browser(&self, agent: &str, signing_key: &str) -> anyhow::Result<()> {
        sqlx::query("delete from signing_keys where agent = ? and signing_key = ?")
            .bind(agent)
            .bind(signing_key)
            .execute(&self.pool)
            .await?;
        Ok(())
    }

    /// The person behind a device, if the device secret matches.
    pub async fn agent_for_device(
        &self,
        signing_key: &str,
        device_secret: &[u8],
    ) -> anyhow::Result<Option<String>> {
        let row =
            sqlx::query("select agent from signing_keys where signing_key = ? and secret_hash = ?")
                .bind(signing_key)
                .bind(secret_hash(device_secret))
                .fetch_optional(&self.pool)
                .await?;
        Ok(row.map(|r| r.get("agent")))
    }

    pub async fn agent_for_signing_key(&self, signing_key: &str) -> anyhow::Result<Option<String>> {
        let row = sqlx::query("select agent from signing_keys where signing_key = ?")
            .bind(signing_key)
            .fetch_optional(&self.pool)
            .await?;
        Ok(row.map(|r| r.get("agent")))
    }
}

/// A browser signed in to a hosted account.
#[derive(Debug)]
pub struct Browser {
    pub key: String,
    pub user_agent: String,
    /// Unix seconds.
    pub seen: i64,
}

fn secret_hash(secret: &[u8]) -> String {
    use sha2::Digest;
    crate::hex::encode(&sha2::Sha256::digest(secret))
}

fn now() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_or(0, |d| i64::try_from(d.as_secs()).unwrap_or(i64::MAX))
}

#[cfg(test)]
mod tests {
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
        for agent in ["gone", "stays"] {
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
        store.forget_person("gone").await.expect("forget");
        assert!(!store.person_exists("gone").await.expect("query"));
        assert!(store.person_exists("stays").await.expect("query"));
        assert!(store.passkey("cred-gone").await.expect("query").is_none());
        assert!(store.passkey("cred-stays").await.expect("query").is_some());
        assert!(store
            .agent_for_signing_key("key-gone")
            .await
            .expect("q")
            .is_none());
        let pushes: i64 = sqlx::query_scalar("select count(*) from push_subscriptions")
            .fetch_one(store.pool())
            .await
            .expect("count");
        assert_eq!(pushes, 1);
        std::fs::remove_dir_all(&dir).ok();
    }
}
