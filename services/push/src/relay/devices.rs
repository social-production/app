//! The devices registered with this relay: one push token per person and device.
use sqlx::sqlite::SqlitePool;
use sqlx::Row;

use super::Registration;

const SCHEMA: &str = "
create table if not exists relay_devices (
  person text not null,
  device text not null,
  platform text not null,
  token text not null,
  updated_at integer not null,
  primary key (person, device)
);";

pub(super) async fn migrate(pool: &SqlitePool) -> anyhow::Result<()> {
    sqlx::raw_sql(SCHEMA).execute(pool).await?;
    Ok(())
}

pub(super) async fn save(
    pool: &SqlitePool,
    person: &str,
    reg: &Registration,
    now_secs: u64,
) -> anyhow::Result<()> {
    sqlx::query(
        "insert into relay_devices (person, device, platform, token, updated_at)
         values (?, ?, ?, ?, ?)
         on conflict (person, device) do update set
           platform = excluded.platform, token = excluded.token, updated_at = excluded.updated_at",
    )
    .bind(person)
    .bind(&reg.device)
    .bind(&reg.platform)
    .bind(&reg.token)
    .bind(i64::try_from(now_secs).unwrap_or(i64::MAX))
    .execute(pool)
    .await?;
    Ok(())
}

pub(super) async fn forget(pool: &SqlitePool, person: &str, device: &str) -> anyhow::Result<()> {
    sqlx::query("delete from relay_devices where person = ? and device = ?")
        .bind(person)
        .bind(device)
        .execute(pool)
        .await?;
    Ok(())
}

/// Everyone with a device registered here.
pub(super) async fn people(pool: &SqlitePool) -> anyhow::Result<Vec<String>> {
    Ok(
        sqlx::query_scalar("select distinct person from relay_devices")
            .fetch_all(pool)
            .await?,
    )
}

/// All of a person's devices, once their account is closed (ADR 0186).
pub(super) async fn forget_all(pool: &SqlitePool, person: &str) -> anyhow::Result<u64> {
    let gone = sqlx::query("delete from relay_devices where person = ?")
        .bind(person)
        .execute(pool)
        .await?;
    Ok(gone.rows_affected())
}

pub(super) async fn find(
    pool: &SqlitePool,
    person: &str,
    device: &str,
) -> anyhow::Result<Option<Registration>> {
    let row =
        sqlx::query("select platform, token from relay_devices where person = ? and device = ?")
            .bind(person)
            .bind(device)
            .fetch_optional(pool)
            .await?;
    Ok(row.map(|r| Registration {
        device: device.to_string(),
        platform: r.get("platform"),
        token: r.get("token"),
    }))
}
