//! Local seeds only: accounts made at start from known seeds, so browser tests can log the dev
//! founders in on a fresh seed. Since ADR 0128 a log-in only restores, and a phrase nobody
//! has used has no history to restore, so `signInFounders` had nothing to log in to.
//!
//! Off unless `SP_DEV_ACCOUNTS` lists the seeds (comma-separated hex, 32 bytes each);
//! `scripts/dev-seed.sh` sets it from `tests/e2e/fixtures/dev-founders.json`. The Railway seed
//! never sets it.

use holo_hash::AgentPubKeyB64;

use crate::node::Node;
use crate::store::Store;

/// The environment variable that lists the seeds.
pub const VAR: &str = "SP_DEV_ACCOUNTS";

/// Host an account for each listed seed that has none yet, as a sign-up would.
pub async fn create(node: &Node, store: &Store, happ: &std::path::Path) -> anyhow::Result<()> {
    let Ok(list) = std::env::var(VAR) else {
        return Ok(());
    };
    for hex in list.split(',').map(str::trim).filter(|s| !s.is_empty()) {
        let seed = decode(hex)?;
        let agent = node.import_seed(&seed).await?;
        let key = AgentPubKeyB64::from(agent.clone()).to_string();
        if store.person_exists(&key).await? {
            continue;
        }
        Box::pin(node.ensure_hosted(&agent, happ, false)).await?;
        store.upsert_person(&key).await?;
        tracing::info!(agent = %key, "dev account created ({VAR})");
    }
    Ok(())
}

fn decode(hex: &str) -> anyhow::Result<[u8; 32]> {
    anyhow::ensure!(hex.len() == 64, "{VAR}: each seed is 64 hex characters");
    let mut seed = [0_u8; 32];
    for (i, byte) in seed.iter_mut().enumerate() {
        *byte = u8::from_str_radix(&hex[i * 2..i * 2 + 2], 16)
            .map_err(|_| anyhow::anyhow!("{VAR}: not hex"))?;
    }
    Ok(seed)
}

#[cfg(test)]
mod tests {
    use super::decode;

    #[test]
    fn decodes_a_seed() -> anyhow::Result<()> {
        let hex = "00ff".repeat(16);
        let seed = decode(&hex)?;
        assert_eq!(seed[0], 0);
        assert_eq!(seed[1], 255);
        assert!(decode("abc").is_err());
        assert!(decode(&"zz".repeat(32)).is_err());
        Ok(())
    }
}
