//! How much network data a node holds, for the Network page (ADR 0132): the conductor's
//! shared-network (DHT) databases of the networks it is in now. A conductor's data folder also
//! keeps its keystore, compiled zomes, each hosted person's own chain and the databases of
//! networks it has left (every wipe makes new ones), so its size overstates what it holds.

use std::path::Path;

/// Bytes in `dir`'s DHT databases whose name mentions one of `dnas` (base64 DNA hashes,
/// `uhC0k…`): Holochain 0.7's `dht-<dna>.db` (and its `-wal`/`-shm`), or any file under a `dht`
/// folder (older layouts). Unreadable entries count as nothing.
#[must_use]
pub fn network_bytes(dir: &Path, dnas: &[String]) -> u64 {
    walk(dir, false, dnas)
}

fn walk(dir: &Path, in_dht: bool, dnas: &[String]) -> u64 {
    let Ok(entries) = std::fs::read_dir(dir) else {
        return 0;
    };
    entries
        .flatten()
        .map(|entry| {
            let name = entry.file_name().to_string_lossy().into_owned();
            match entry.metadata() {
                Ok(meta) if meta.is_dir() => walk(&entry.path(), in_dht || name == "dht", dnas),
                Ok(meta)
                    if (in_dht || name.starts_with("dht-"))
                        && dnas.iter().any(|d| name.contains(d.as_str())) =>
                {
                    meta.len()
                }
                _ => 0,
            }
        })
        .sum()
}

#[cfg(test)]
mod tests {
    use super::network_bytes;

    #[test]
    fn counts_only_current_networks_dht_databases() {
        let root = std::env::temp_dir().join(format!("held-{}", std::process::id()));
        let write = |path: &str, len: usize| {
            let file = root.join(path);
            std::fs::create_dir_all(file.parent().expect("a parent")).expect("a folder");
            std::fs::write(file, vec![0u8; len]).expect("a file");
        };
        write("databases/dht/uhC0knew", 100);
        write("databases/dht/uhC0knew-wal", 10);
        write("databases/dht/uhC0kold", 1_000);
        write("databases/authored/uhC0knew-uhCAkme", 5_000);
        write("lair/store.sqlite", 7_000);
        // Holochain 0.7's layout: one folder, `dht-<dna>.db` beside the other databases.
        write("databases/dht-uhC0knew.db", 1);
        write("databases/dht-uhC0knew.db-wal", 2);
        write("databases/dht-uhC0kold.db", 1_000);
        write("databases/authored-uhC0knew-uhCAkme.db", 5_000);
        let dnas = ["uhC0knew".to_owned()];
        assert_eq!(network_bytes(&root, &dnas), 113);
        std::fs::remove_dir_all(&root).expect("cleaned up");
    }
}
