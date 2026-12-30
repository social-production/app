//! Free-standing operations against the `CapGrant` table.

use crate::models::dht::CapGrantRow;
use holo_hash::{ActionHash, AgentPubKey};
use sqlx::{Executor, Sqlite};

pub(crate) async fn insert_cap_grant<'e, E>(
    executor: E,
    action_hash: &ActionHash,
    cap_access: i64,
    tag: Option<&str>,
) -> sqlx::Result<()>
where
    E: Executor<'e, Database = Sqlite>,
{
    sqlx::query("INSERT INTO CapGrant (action_hash, cap_access, tag) VALUES (?, ?, ?)")
        .bind(action_hash.get_raw_36())
        .bind(cap_access)
        .bind(tag)
        .execute(executor)
        .await?;
    Ok(())
}

pub(crate) async fn get_cap_grants_by_access<'e, E>(
    executor: E,
    author: AgentPubKey,
    cap_access: i64,
) -> sqlx::Result<Vec<CapGrantRow>>
where
    E: Executor<'e, Database = Sqlite>,
{
    sqlx::query_as(
        "SELECT cg.action_hash, cg.cap_access, cg.tag
         FROM CapGrant cg
         JOIN Action ON cg.action_hash = Action.hash
         WHERE cg.cap_access = ? AND Action.author = ?
         ORDER BY Action.seq",
    )
    .bind(cap_access)
    .bind(author.get_raw_36())
    .fetch_all(executor)
    .await
}

/// Social Production patch (ADR 0210): the entries of the grants `author` made and hasn't updated or
/// deleted since, those with a secret or those without, in one question. What it leaves out is
/// what `entry_updated_or_deleted_by_author` in `holochain_state` says of an entry.
pub(crate) async fn get_live_cap_grant_entries<'e, E>(
    executor: E,
    author: &AgentPubKey,
    with_secret: bool,
) -> sqlx::Result<Vec<Vec<u8>>>
where
    E: Executor<'e, Database = Sqlite>,
{
    sqlx::query_scalar(
        "SELECT COALESCE(e.blob, p.blob)
         FROM CapGrant cg
         JOIN Action a ON cg.action_hash = a.hash
         LEFT JOIN Entry e ON e.hash = a.entry_hash
         LEFT JOIN PrivateEntry p ON p.hash = a.entry_hash AND p.author = a.author
         WHERE (cg.cap_access <> 0) = ? AND a.author = ?
           AND COALESCE(e.blob, p.blob) IS NOT NULL
           AND NOT EXISTS (SELECT 1 FROM UpdatedRecord u JOIN Action m ON u.action_hash = m.hash
                           WHERE u.original_entry_hash = a.entry_hash
                             AND m.author = a.author AND m.record_validity IS NOT 2)
           AND NOT EXISTS (SELECT 1 FROM DeletedRecord d JOIN Action m ON d.action_hash = m.hash
                           WHERE d.deletes_entry_hash = a.entry_hash
                             AND m.author = a.author AND m.record_validity IS NOT 2)
         ORDER BY cg.cap_access, a.seq",
    )
    .bind(with_secret)
    .bind(author.get_raw_36())
    .fetch_all(executor)
    .await
}

pub(crate) async fn get_cap_grants_by_tag<'e, E>(
    executor: E,
    author: AgentPubKey,
    tag: &str,
) -> sqlx::Result<Vec<CapGrantRow>>
where
    E: Executor<'e, Database = Sqlite>,
{
    sqlx::query_as(
        "SELECT cg.action_hash, cg.cap_access, cg.tag
         FROM CapGrant cg
         JOIN Action ON cg.action_hash = Action.hash
         WHERE cg.tag = ? AND Action.author = ?
         ORDER BY Action.seq",
    )
    .bind(tag)
    .bind(author.get_raw_36())
    .fetch_all(executor)
    .await
}
