//! The seed stops keeping what moderators removed (ADR 0184). Holochain never deletes a record's
//! content, but on this node it is one row of the network's `Entry` table, shared by every
//! hosted account. Each round takes a removed item's rows out, so no page, no account here and
//! no other node gets them from this one: gossip then sends the action alone. They wait in a
//! table of our own in the same encrypted file, read by nobody, in case moderators put the item
//! back; after `KEEP_DAYS` they are erased for good.

mod tables;

use std::collections::BTreeSet;
use std::path::{Path, PathBuf};
use std::sync::{Arc, RwLock};

use anyhow::Context;
use archive::{Calls, Scoped};
use holochain::prelude::*;
use holochain_data::kind::Dht;
use holochain_data::{DbKey, HolochainDataConfig};
use serde::{Deserialize, Serialize};
use sqlx::{Pool, Sqlite};
use tokio::sync::OnceCell;

use super::archivist::{provisioned, AsArchivist};
use super::Node;
use tables::{forget, give_back, hold, prepare};

/// How long a removed item can still be put back with its content (ADR 0184).
pub const KEEP_DAYS: i64 = 30;
const KEEP_US: i64 = KEEP_DAYS * 24 * 3600 * 1_000_000;

/// This node's removed items: whose rows it holds back, and which spaces guests can't read.
#[derive(Clone)]
pub struct Erasing {
    databases: PathBuf,
    passphrase: Arc<std::sync::Mutex<sodoken::LockedArray>>,
    directory: Arc<OnceCell<Pool<Sqlite>>>,
    commons: Arc<OnceCell<Pool<Sqlite>>>,
    spaces: Arc<RwLock<BTreeSet<ActionHash>>>,
}

/// The parts of the directory's `TakedownView` read here.
#[derive(Deserialize, Debug)]
struct Takedown {
    id: ActionHash,
    space: ActionHash,
    item: ActionHash,
    listing: Option<ActionHash>,
    put_back: Option<serde::de::IgnoredAny>,
}

#[derive(Deserialize, Debug)]
struct Behind {
    entries: Vec<EntryHash>,
    author: AgentPubKey,
}

#[derive(Serialize, Debug)]
struct Copies {
    item: ActionHash,
    listing: Option<ActionHash>,
    author: AgentPubKey,
}

impl Erasing {
    pub fn new(data_root: &Path, passphrase: Arc<std::sync::Mutex<sodoken::LockedArray>>) -> Self {
        Self {
            databases: data_root.join("databases"),
            passphrase,
            directory: Arc::default(),
            commons: Arc::default(),
            spaces: Arc::default(),
        }
    }

    /// Whether a moderator removed this whole space.
    pub fn removed(&self, space: &ActionHash) -> bool {
        self.spaces.read().is_ok_and(|s| s.contains(space))
    }

    /// Our own small pool on a network's database, opened the first time something is removed.
    async fn open(&self, cell: &CellId) -> anyhow::Result<Pool<Sqlite>> {
        let locked = tokio::fs::read_to_string(self.databases.join("db.key"))
            .await
            .context("read db.key")?;
        let key = DbKey::load(locked, self.passphrase.clone()).await?;
        let config = HolochainDataConfig::new().with_key(key).with_max_readers(2);
        let id = Dht::new(Arc::new(cell.dna_hash().clone()));
        let db = holochain_data::open_db(&self.databases, id, config).await?;
        prepare(db.pool()).await?;
        Ok(db.pool().clone())
    }
}

impl Node {
    /// Hold back what is removed, give back what moderators put back, and erase what has waited
    /// long enough. Returns how many entries went out of use now.
    pub async fn erase_round(&self, happ: &Path) -> anyhow::Result<u64> {
        let app = self.archivist_app(happ).await?;
        let cells = (
            provisioned(&app, "directory")?,
            provisioned(&app, "project")?,
        );
        let calls = AsArchivist {
            node: self,
            agent: app.agent_pub_key.clone(),
        };
        let takedowns: Vec<Takedown> = calls.call(&cells.0, "identity", "takedowns", ()).await?;
        if takedowns.is_empty() {
            return Ok(0);
        }
        let gone: BTreeSet<ActionHash> = takedowns
            .iter()
            .filter(|t| t.put_back.is_none() && t.item == t.space)
            .map(|t| t.space.clone())
            .collect();
        if let Ok(mut spaces) = self.erasing.spaces.write() {
            *spaces = gone;
        }
        let e = &self.erasing;
        let directory = e.directory.get_or_try_init(|| e.open(&cells.0)).await?;
        let commons = e.commons.get_or_try_init(|| e.open(&cells.1)).await?;
        let mut held = 0;
        for t in takedowns {
            let id = t.id.get_raw_39().to_vec();
            if t.put_back.is_some() {
                give_back(directory, &id).await?;
                give_back(commons, &id).await?;
                continue;
            }
            let at = Scoped {
                space: t.space.clone(),
                input: t.item.clone(),
            };
            let behind: Behind = calls
                .call(&cells.1, "discussion", "behind_removed", at)
                .await?;
            let copies = Copies {
                item: t.item,
                listing: t.listing,
                author: behind.author,
            };
            let copies: Vec<EntryHash> = calls
                .call(&cells.0, "identity", "takedown_copies", copies)
                .await?;
            held += hold(commons, &id, &behind.entries).await?;
            held += hold(directory, &id, &copies).await?;
        }
        let before = Timestamp::now().as_micros() - KEEP_US;
        forget(directory, before).await?;
        forget(commons, before).await?;
        Ok(held)
    }
}
