//! The browsers signed in to hosted accounts, for people's lists of devices (ADR 0175).

use sqlx::Row;

use super::{now, Store};

/// A browser signed in to a hosted account.
#[derive(Debug)]
pub struct Browser {
    pub key: String,
    pub user_agent: String,
    /// Unix seconds.
    pub seen: i64,
}

impl Store {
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
}
