//! Gossip asks what was written in one of 512 sectors in one span of time, up to ten thousand
//! times for somebody new, and nothing is filed meanwhile (ADR 0217). Each question may only look
//! at its own sector.

use std::sync::Arc;
use std::time::Instant;

use holo_hash::DnaHash;
use holochain_data::kind::Dht;
use holochain_data::{open_db, DatabaseIdentifier, HolochainDataConfig};
use sqlx::sqlite::SqliteConnectOptions;
use sqlx::{ConnectOptions, SqliteConnection};

const ACTIONS: u32 = 5000;
const SECTOR: u32 = 1 << 23;

fn hash(n: u32, kind: u8) -> Vec<u8> {
    let mut hash = vec![kind; 36];
    hash[..4].copy_from_slice(&n.to_be_bytes());
    hash
}

/// `ACTIONS` actions, one a second, with four operations each, spread over every location.
async fn fill(db: &mut SqliteConnection) {
    sqlx::query("BEGIN").execute(&mut *db).await.expect("begin");
    for n in 0..ACTIONS {
        sqlx::query("INSERT INTO Action VALUES (?, ?, ?, NULL, ?, 1, ?, ?, NULL, 0, 1)")
            .bind(hash(n, 1))
            .bind(hash(n, 2))
            .bind(n)
            .bind(i64::from(n) * 1_000_000)
            .bind(vec![0u8; 200])
            .bind(vec![0u8; 64])
            .execute(&mut *db)
            .await
            .expect("action");
        for op in 0..4 {
            let id = n * 4 + op;
            sqlx::query("INSERT INTO ChainOp VALUES (?, 1, ?, ?, ?, 1, 1, 0, 0, 0, 100)")
                .bind(hash(id, 3))
                .bind(hash(n, 1))
                .bind(hash(id, 4))
                .bind(id.wrapping_mul(2_654_435_761))
                .execute(&mut *db)
                .await
                .expect("operation");
        }
    }
    sqlx::query("COMMIT").execute(db).await.expect("commit");
}

#[tokio::test]
async fn a_question_about_one_sector_looks_at_no_other() {
    let dir = std::env::temp_dir().join(format!("sp-sectors-{}", uuid::Uuid::new_v4()));
    std::fs::create_dir_all(&dir).expect("a folder");
    let id = Dht::new(Arc::new(DnaHash::from_raw_36(vec![9; 36])));
    let file = dir.join(id.database_id());
    let db = open_db(&dir, id, HolochainDataConfig::new()).await;
    let db = db.expect("a database");
    let raw = SqliteConnectOptions::new().filename(file).connect().await;
    fill(&mut raw.expect("connect")).await;

    let until = i64::from(ACTIONS) * 1_000_000;
    let ask = |from, to, start| db.as_ref().op_hashes_in_time_slice(from, to, start, until);
    let began = Instant::now();
    let everything = ask(0, u32::MAX, 0).await.expect("everything").len();
    let whole = began.elapsed();
    assert_eq!(everything, 4 * ACTIONS as usize);

    let began = Instant::now();
    let mut found = 0;
    for sector in 0..512 {
        let from = sector * SECTOR;
        found += ask(from, from + (SECTOR - 1), 0).await.expect("one").len();
    }
    let sectors = began.elapsed();
    assert_eq!(found, everything, "every sector together is everything");

    // Around the end of the circle, and only the second half of the time.
    let around = ask(u32::MAX - SECTOR, SECTOR, until / 2).await;
    let end = ask(u32::MAX - SECTOR, u32::MAX, until / 2).await;
    let beginning = ask(0, SECTOR, until / 2).await;
    let halves = end.expect("end").len() + beginning.expect("beginning").len();
    assert_eq!(around.expect("around").len(), halves);

    println!("everything at once {whole:?}, 512 sectors {sectors:?}");
    assert!(
        sectors < whole * 40,
        "512 sectors took {sectors:?}, everything at once {whole:?}"
    );
}
