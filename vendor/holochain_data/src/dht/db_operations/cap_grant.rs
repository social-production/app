//! `DbRead<Dht>` / `DbWrite<Dht>` API for the `CapGrant` table.

use super::super::inner::cap_grant;
use crate::handles::{DbRead, DbWrite};
use crate::kind::Dht;
use crate::models::dht::CapGrantRow;
use holo_hash::{ActionHash, AgentPubKey};

impl DbWrite<Dht> {
    pub async fn insert_cap_grant(
        &self,
        action_hash: &ActionHash,
        cap_access: i64,
        tag: Option<&str>,
    ) -> sqlx::Result<()> {
        cap_grant::insert_cap_grant(self.pool(), action_hash, cap_access, tag).await
    }
}

impl DbRead<Dht> {
    pub async fn get_cap_grants_by_access(
        &self,
        author: AgentPubKey,
        cap_access: i64,
    ) -> sqlx::Result<Vec<CapGrantRow>> {
        let mut conn = self.timed_conn().await?;
        cap_grant::get_cap_grants_by_access(&mut *conn, author, cap_access).await
    }

    /// The entries of `author`'s grants that still hold (Social Production patch, ADR 0210).
    pub async fn get_live_cap_grant_entries(
        &self,
        author: &AgentPubKey,
        with_secret: bool,
    ) -> sqlx::Result<Vec<Vec<u8>>> {
        let mut conn = self.timed_conn().await?;
        cap_grant::get_live_cap_grant_entries(&mut *conn, author, with_secret).await
    }

    pub async fn get_cap_grants_by_tag(
        &self,
        author: AgentPubKey,
        tag: &str,
    ) -> sqlx::Result<Vec<CapGrantRow>> {
        let mut conn = self.timed_conn().await?;
        cap_grant::get_cap_grants_by_tag(&mut *conn, author, tag).await
    }
}
