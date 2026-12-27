//! A one-time fresh start for the seed node's data (owner, 2026-11-16: test data only).
//!
//! After the project reset of 2026-11-15 (PR #160) the live keystore failed every request
//! ("lair connection recv loop ended", `ConnectionAborted`), so the archivist could not be
//! installed and the node hosted nothing. Its storage (the keystore, the conductor's
//! databases and `gateway.sqlite`, all on the `/data` volume) is cleared once: when the
//! `generation` file in the data directory does not hold `GENERATION`, everything in it is
//! removed and the file is written. Bump `GENERATION` to wipe again; leave it to keep data.
//!
//! The keystore stays: it holds the founding key that `dnas/directory/dna.yaml` names, and without
//! it no sign-up could become a founder (ADR 0135).
use std::path::Path;

use anyhow::Context;

// Left as it is on purpose at the reset of ADR 0188 and 0184: a wipe would sign everybody out, and would
// make going back impossible. That reset leaves the old network's data where it is instead (ADR
// 0198), and later ones move it (ADR 0131).
const GENERATION: &str = "devices";

/// Clear `data_dir` unless it already holds this generation's data.
pub fn fresh_start_once(data_dir: &Path) -> anyhow::Result<()> {
    std::fs::create_dir_all(data_dir)?;
    let marker = data_dir.join("generation");
    let current = std::fs::read_to_string(&marker).unwrap_or_default();
    if current.trim() == GENERATION {
        return Ok(());
    }
    let before = free_mb(data_dir);
    let mut removed = 0;
    for entry in std::fs::read_dir(data_dir)? {
        let path = entry?.path();
        if path.file_name().is_some_and(|n| n == "conductor") {
            for inner in std::fs::read_dir(&path)? {
                let inner = inner?.path();
                if !is_keystore(&inner) {
                    remove(&inner)?;
                    removed += 1;
                }
            }
            continue;
        }
        remove(&path)?;
        removed += 1;
    }
    std::fs::write(&marker, GENERATION)?;
    tracing::warn!(
        generation = GENERATION,
        removed,
        free_mb_before = before,
        free_mb_after = free_mb(data_dir),
        "data directory cleared for a fresh start"
    );
    Ok(())
}

/// Lair's settings and its encrypted store (`node/mod.rs` opens them in the conductor's folder).
fn is_keystore(path: &Path) -> bool {
    path.file_name().and_then(|n| n.to_str()).is_some_and(|n| {
        n == "lair-keystore-config.yaml" || n == "store_file" || n.starts_with("store_file-")
    })
}

fn remove(path: &Path) -> anyhow::Result<()> {
    if path.is_dir() {
        std::fs::remove_dir_all(path)
    } else {
        std::fs::remove_file(path)
    }
    .with_context(|| format!("remove {}", path.display()))
}

/// Free space on the data directory's disk in MB, for the log (0 if unknown).
fn free_mb(dir: &Path) -> u64 {
    nix::sys::statvfs::statvfs(dir)
        .map_or(0, |s| s.blocks_available() * s.fragment_size() / 1_048_576)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn clears_once_then_keeps() -> anyhow::Result<()> {
        let dir = std::env::temp_dir().join(format!("wipe-test-{}", std::process::id()));
        let conductor = dir.join("conductor");
        std::fs::create_dir_all(conductor.join("databases"))?;
        for kept in ["lair-keystore-config.yaml", "store_file", "store_file-wal"] {
            std::fs::write(conductor.join(kept), b"keys")?;
        }
        std::fs::write(dir.join("gateway.sqlite"), b"old")?;
        fresh_start_once(&dir)?;
        assert!(!conductor.join("databases").exists());
        assert_eq!(std::fs::read(conductor.join("store_file"))?, b"keys");
        assert!(conductor.join("lair-keystore-config.yaml").exists());
        assert!(conductor.join("store_file-wal").exists());
        assert!(!dir.join("gateway.sqlite").exists());
        std::fs::write(dir.join("gateway.sqlite"), b"new")?;
        fresh_start_once(&dir)?;
        assert!(dir.join("gateway.sqlite").exists());
        std::fs::remove_dir_all(&dir)?;
        Ok(())
    }
}
