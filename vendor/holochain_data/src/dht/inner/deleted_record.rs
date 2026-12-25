//! Free-standing operations against the `DeletedRecord` table.

use crate::models::dht::DeletedRecordRow;
use holo_hash::{ActionHash, EntryHash};
use sqlx::{Executor, Sqlite};

/// Parameters for inserting a row into the `DeletedRecord` index table.
pub struct InsertDeletedRecord<'a> {
    /// Hash of the Delete action (primary key).
    pub action_hash: &'a ActionHash,
    /// Hash of the action whose record is being deleted.
    pub deletes_action_hash: &'a ActionHash,
    /// Hash of the entry whose record is being deleted.
    pub deletes_entry_hash: &'a EntryHash,
}

/// Insert a row into the `DeletedRecord` index table. Returns the number of rows inserted.
pub(crate) async fn insert_deleted_record_index<'a, 'e, E>(
    executor: E,
    record: InsertDeletedRecord<'a>,
) -> sqlx::Result<u64>
where
    E: Executor<'e, Database = Sqlite>,
{
    let result = sqlx::query(
        "INSERT INTO DeletedRecord (action_hash, deletes_action_hash, deletes_entry_hash)
         VALUES (?, ?, ?)",
    )
    .bind(record.action_hash.get_raw_36())
    .bind(record.deletes_action_hash.get_raw_36())
    .bind(record.deletes_entry_hash.get_raw_36())
    .execute(executor)
    .await?;
    Ok(result.rows_affected())
}

pub(crate) async fn get_deleted_records<'e, E>(
    executor: E,
    deletes_action_hash: ActionHash,
) -> sqlx::Result<Vec<DeletedRecordRow>>
where
    E: Executor<'e, Database = Sqlite>,
{
    sqlx::query_as(
        "SELECT action_hash, deletes_action_hash, deletes_entry_hash
         FROM DeletedRecord WHERE deletes_action_hash = ?",
    )
    .bind(deletes_action_hash.get_raw_36())
    .fetch_all(executor)
    .await
}

/// Social Production patch (ADR 0194): whether `get` finds nothing at `action_hash`: validators
/// refused the record, or a delete they didn't refuse takes it away.
pub(crate) async fn is_gone<'e, E>(executor: E, action_hash: &ActionHash) -> sqlx::Result<bool>
where
    E: Executor<'e, Database = Sqlite>,
{
    sqlx::query_scalar(
        "SELECT EXISTS (SELECT 1 FROM Action WHERE hash = ?1 AND record_validity = 2)
             OR EXISTS (SELECT 1 FROM DeletedRecord d JOIN Action da ON da.hash = d.action_hash
                        WHERE d.deletes_action_hash = ?1 AND da.record_validity IS NOT 2)",
    )
    .bind(action_hash.get_raw_36())
    .fetch_one(executor)
    .await
}

/// Social Production patch (ADR 0194): whether validators refused the record at `action_hash`.
pub(crate) async fn is_refused<'e, E>(executor: E, action_hash: &ActionHash) -> sqlx::Result<bool>
where
    E: Executor<'e, Database = Sqlite>,
{
    sqlx::query_scalar(
        "SELECT EXISTS (SELECT 1 FROM Action WHERE hash = ? AND record_validity = 2)",
    )
    .bind(action_hash.get_raw_36())
    .fetch_one(executor)
    .await
}
