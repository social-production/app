//! `DbRead<Dht>` / `DbWrite<Dht>` API for the `DeletedRecord` table.

use super::super::inner::action;
use super::super::inner::deleted_record::{self, InsertDeletedRecord};
use crate::handles::{DbRead, DbWrite};
use crate::kind::Dht;
use crate::models::dht::DeletedRecordRow;
use holo_hash::{ActionHash, AgentPubKey};
use holochain_integrity_types::prelude::Entry;
use holochain_zome_types::prelude::SignedActionHashed;

impl DbWrite<Dht> {
    /// Insert a row into the `DeletedRecord` index table. Returns the number of rows inserted.
    pub async fn insert_deleted_record_index(
        &self,
        record: InsertDeletedRecord<'_>,
    ) -> sqlx::Result<u64> {
        deleted_record::insert_deleted_record_index(self.pool(), record).await
    }
}

impl DbRead<Dht> {
    pub async fn get_deleted_records(
        &self,
        deletes_action_hash: ActionHash,
    ) -> sqlx::Result<Vec<DeletedRecordRow>> {
        let mut conn = self.timed_conn().await?;
        deleted_record::get_deleted_records(&mut *conn, deletes_action_hash).await
    }

    /// Social Production patch (ADR 0194): whether the record is refused or deleted.
    pub async fn is_gone(&self, action_hash: &ActionHash) -> sqlx::Result<bool> {
        let mut conn = self.timed_conn().await?;
        deleted_record::is_gone(&mut *conn, action_hash).await
    }

    /// Social Production patch (ADR 0210): the action at `hash` and its entry, unless it is gone.
    pub async fn get_live_action_with_entry(
        &self,
        hash: &ActionHash,
        author: Option<&AgentPubKey>,
    ) -> sqlx::Result<Option<(SignedActionHashed, Option<Entry>)>> {
        let mut conn = self.timed_conn().await?;
        action::get_live_action_with_entry(&mut *conn, hash, author).await
    }

    /// Social Production patch (ADR 0194): whether validators refused the record.
    pub async fn is_refused(&self, action_hash: &ActionHash) -> sqlx::Result<bool> {
        let mut conn = self.timed_conn().await?;
        deleted_record::is_refused(&mut *conn, action_hash).await
    }
}
