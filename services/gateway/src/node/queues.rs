//! How the queues do that everybody on this seed shares, for `/readyz` (ADR 0216). Only of the
//! public networks: that a private chat exists is nobody's business.

use std::collections::BTreeMap;

use holo_hash::{DnaHash, DnaHashB64};
use holochain::core::queue_consumer::figures;

/// `networks` is each role's public network, as `cell_counts` lists them.
pub fn queues(networks: &BTreeMap<String, String>) -> serde_json::Value {
    let of = |hash: &String| {
        let dna: DnaHash = DnaHashB64::from_b64_str(hash).ok()?.into();
        let queues = figures::of(&dna).into_iter().map(|(name, f)| {
            let figures = serde_json::json!({
                "rounds": f.rounds,
                "failed": f.failed,
                "failedInARow": f.in_a_row.0,
                "longestMs": f.longest.as_millis(),
                "runningMs": f.since.map(|s| s.elapsed().as_millis()),
                "waiting": f.waiting,
            });
            (name.trim_end_matches("_consumer").to_string(), figures)
        });
        Some(serde_json::Value::Object(queues.collect()))
    };
    let all: serde_json::Map<String, serde_json::Value> = networks
        .iter()
        .filter_map(|(role, hash)| Some((role.clone(), of(hash)?)))
        .collect();
    serde_json::Value::Object(all)
}

/// Two rounds that write to one network's database at once: the second waits its turn.
#[cfg(test)]
mod tests {
    use std::sync::Arc;

    use holochain_data::kind::PeerMetaStore;
    use holochain_data::{open_db, HolochainDataConfig};

    use super::*;

    #[tokio::test]
    async fn who_reads_before_it_writes_is_not_turned_away() {
        let dir = std::env::temp_dir().join(format!("sp-busy-{}", uuid::Uuid::new_v4()));
        std::fs::create_dir_all(&dir).expect("a folder");
        let id = PeerMetaStore::new(Arc::new(DnaHash::from_raw_36(vec![9; 36])));
        let db = open_db(&dir, id, HolochainDataConfig::new());
        let db = db.await.expect("a database");

        let mut first = db.begin().await.expect("begin");
        first.as_mut().get("peer", "key").await.expect("read");
        let other = db.clone();
        let second = tokio::spawn(async move {
            let mut tx = other.begin().await?;
            tx.put("peer", "key", b"second", None).await?;
            tx.commit().await
        });
        tokio::time::sleep(std::time::Duration::from_millis(300)).await;
        let wrote = first.put("peer", "key", b"first", None).await;
        wrote.expect("the first is not refused");
        first.commit().await.expect("commit");
        second
            .await
            .expect("task")
            .expect("and the second came after");
    }
}
