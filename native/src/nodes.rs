//! This desktop's part of the Network page (ADR 0132): its archivist says once an hour what
//! the desktop is (storage, data held, whether it helps others find the network), and the
//! index sums every node's note for `feed_index`'s `network` route.

use std::path::{Path, PathBuf};

use archive::network::NodeNote;
use archive::{Calls, PeopleIndex};
use holochain_types::prelude::CellId;

use crate::{helping, storage};

/// What this desktop says about itself.
pub fn note(data_dir: &Path) -> NodeNote {
    NodeNote {
        kind: "desktop".into(),
        storage: storage::mode(data_dir).name().into(),
        version: env!("CARGO_PKG_VERSION").into(),
        held_bytes: folder_bytes(data_dir),
        index: storage::mode(data_dir).runs_index(),
        help: helping::read(data_dir).enabled,
        hosted: 0,
    }
}

/// Announce this desktop (when `announce`) and refresh the network summary in `people`.
pub async fn round(
    calls: &impl Calls,
    directory: &CellId,
    people: &PeopleIndex,
    data_dir: Option<PathBuf>,
    announce: bool,
) -> anyhow::Result<usize> {
    if let (true, Some(dir)) = (announce, data_dir) {
        let text = serde_json::to_string(&note(&dir))?;
        let _: serde::de::IgnoredAny = calls
            .call(directory, "health", "announce_node", text)
            .await?;
    }
    archive::network_round(calls, directory, people.network()).await
}

/// Bytes in `dir` and below (files only; unreadable entries count as nothing).
pub fn folder_bytes(dir: &Path) -> u64 {
    let Ok(entries) = std::fs::read_dir(dir) else {
        return 0;
    };
    entries
        .flatten()
        .map(|entry| match entry.metadata() {
            Ok(meta) if meta.is_dir() => folder_bytes(&entry.path()),
            Ok(meta) => meta.len(),
            Err(_) => 0,
        })
        .sum()
}
