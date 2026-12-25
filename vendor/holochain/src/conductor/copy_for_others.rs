//! Social Production patch (ADR 0183): the copy a phone keeps for others while it charges.
//!
//! A phone keeps what is its owner's and what they opened (`target_arc_factor` 0). While it helps,
//! it keeps everything of the public networks. Holochain stores both in the same tables and can't
//! tell them apart afterwards, so this writes down what isn't part of the copy, in a table of its
//! own beside Holochain's: all that was there before the copy began, and what the person opened
//! since. Removing the copy removes the rest, except what the person wrote themselves.
//!
//! Private chats and events are clones. Nothing here ever touches those (`public_cells`).

use super::conductor::Conductor;
use super::error::{ConductorError, ConductorResult};
use super::space::Spaces;
use holo_hash::{AgentPubKey, DnaHash};
use holochain_p2p::actor::Keep;
use holochain_state::data::{open_db, DbWrite, Dht};
use holochain_types::prelude::{AnyLinkableHash, AppStatus, CellId, InstalledApp};
use sqlx::{Connection, SqliteConnection};
use std::collections::{HashMap, HashSet};
use std::sync::Arc;
use std::time::Duration;

/// How many rows go in one step, so nobody waits long for the database.
const STEP: i64 = 2000;
/// What was opened is written down this soon after.
const NOTE_AFTER: Duration = Duration::from_millis(500);

const EXISTS: &str =
    "SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = 'SpOpened'";
const BEGIN: [&str; 5] = [
    "CREATE TABLE SpOpened (hash BLOB PRIMARY KEY) STRICT, WITHOUT ROWID",
    "CREATE TABLE SpCopy (complete INTEGER NOT NULL) STRICT",
    "INSERT INTO SpCopy (complete) VALUES (0)",
    "INSERT OR IGNORE INTO SpOpened SELECT hash FROM Action",
    "INSERT OR IGNORE INTO SpOpened SELECT hash FROM Entry",
];
/// Opened while the phone wasn't helping. Once the copy reaches these, nothing tells them apart.
const RESUME: &str =
    "INSERT OR IGNORE INTO SpOpened SELECT action_hash FROM ChainOp WHERE locally_validated = 0";
const NOTE: &str = "INSERT OR IGNORE INTO SpOpened (hash) VALUES (?)";

const PREPARE: [&str; 4] = [
    // From here on it isn't whole any more, also when the phone is switched off half-way.
    "UPDATE SpCopy SET complete = 0",
    "CREATE TEMP TABLE IF NOT EXISTS SpOwn (agent BLOB PRIMARY KEY) WITHOUT ROWID",
    "CREATE TEMP TABLE IF NOT EXISTS SpGone (hash BLOB PRIMARY KEY) WITHOUT ROWID",
    "DELETE FROM SpOwn",
];
const OWN: &str = "INSERT OR IGNORE INTO SpOwn (agent) VALUES (?)";
/// What was deleted or changed stays so: the marks go with what they are about.
const MARKS: [&str; 3] = [
    "INSERT OR IGNORE INTO SpOpened SELECT action_hash FROM DeletedRecord
     WHERE deletes_action_hash IN (SELECT hash FROM SpOpened)
        OR deletes_action_hash IN (SELECT hash FROM Action WHERE author IN SpOwn)",
    "INSERT OR IGNORE INTO SpOpened SELECT action_hash FROM DeletedLink
     WHERE create_link_hash IN (SELECT hash FROM SpOpened)
        OR create_link_hash IN (SELECT hash FROM Action WHERE author IN SpOwn)",
    "INSERT OR IGNORE INTO SpOpened SELECT action_hash FROM UpdatedRecord
     WHERE original_action_hash IN (SELECT hash FROM SpOpened)
        OR original_action_hash IN (SELECT hash FROM Action WHERE author IN SpOwn)",
];
const WAITING: &str = "DELETE FROM LimboChainOp WHERE action_hash IN (
     SELECT hash FROM Action WHERE author NOT IN SpOwn AND hash NOT IN (SELECT hash FROM SpOpened))";
const PICK_ACTIONS: &str = "INSERT INTO SpGone SELECT hash FROM Action
     WHERE hash > ? AND author NOT IN SpOwn AND hash NOT IN (SELECT hash FROM SpOpened)
       AND NOT EXISTS (SELECT 1 FROM ChainOp
                       WHERE ChainOp.action_hash = Action.hash AND locally_validated = 0)
     ORDER BY hash LIMIT ?";
/// The sums that gossip compares are stored too, and would still count what is gone. They go with
/// every step, so a phone that is switched off half-way doesn't think it has what it lost.
const FORGET_SUMS: &str = "DELETE FROM SliceHash";
const DROP_ACTIONS: [&str; 6] = [
    FORGET_SUMS,
    "DELETE FROM ValidationReceipt WHERE op_hash IN (
         SELECT hash FROM ChainOp WHERE action_hash IN SpGone)",
    "DELETE FROM ChainOpPublish WHERE op_hash IN (
         SELECT hash FROM ChainOp WHERE action_hash IN SpGone)",
    "DELETE FROM LimboChainOp WHERE action_hash IN SpGone",
    "DELETE FROM ChainOp WHERE action_hash IN SpGone",
    "DELETE FROM Action WHERE hash IN SpGone",
];
const PICK_ENTRIES: &str = "INSERT INTO SpGone SELECT hash FROM Entry
     WHERE hash > ? AND hash NOT IN (SELECT hash FROM SpOpened)
       AND hash NOT IN (SELECT entry_hash FROM Action WHERE entry_hash IS NOT NULL)
     ORDER BY hash LIMIT ?";
const DROP_ENTRIES: [&str; 2] = [FORGET_SUMS, "DELETE FROM Entry WHERE hash IN SpGone"];
const GIVE_BACK: &str = "VACUUM";
const FINISH: [&str; 2] = ["DROP TABLE SpOpened", "DROP TABLE SpCopy"];
const SETTLE: &str = "PRAGMA wal_checkpoint(TRUNCATE)";

fn db(e: sqlx::Error) -> ConductorError {
    ConductorError::other(e)
}

/// The copies on this node, by network. Empty on computers and servers, which keep everything.
#[derive(Clone, Default)]
pub(crate) struct Copies {
    known: Arc<parking_lot::Mutex<HashMap<DnaHash, Arc<Copy>>>>,
    /// The networks it helps in now.
    helping: Arc<parking_lot::Mutex<HashSet<DnaHash>>>,
}

impl Copies {
    fn get(&self, dna_hash: &DnaHash) -> Option<Arc<Copy>> {
        self.known.lock().get(dna_hash).cloned()
    }

    /// The network's database files go: let go of them.
    pub(crate) fn forget(&self, dna_hash: &DnaHash) {
        self.known.lock().remove(dna_hash);
        self.helping.lock().remove(dna_hash);
    }

    /// The person read these. Costs nothing on a node without a copy.
    pub(crate) fn opened(&self, dna_hash: &DnaHash, hashes: Vec<Vec<u8>>) {
        if let Some(copy) = self.get(dna_hash) {
            copy.note(hashes);
        }
    }
}

/// One network's copy, on a connection of its own.
struct Copy {
    db: DbWrite<Dht>,
    noted: parking_lot::Mutex<HashSet<Vec<u8>>>,
}

impl Copy {
    async fn open(spaces: &Spaces, dna_hash: &DnaHash) -> ConductorResult<Self> {
        let db = open_db(
            spaces.db_dir.to_path_buf(),
            Dht::new(Arc::new(dna_hash.clone())),
            spaces.space_data_config.clone().with_max_readers(1),
        )
        .await
        .map_err(db)?;
        Ok(Self {
            db,
            noted: Default::default(),
        })
    }

    async fn exists(&self) -> ConductorResult<bool> {
        let (n,): (i64,) = sqlx::query_as(EXISTS)
            .fetch_one(self.db.pool())
            .await
            .map_err(db)?;
        Ok(n > 0)
    }

    /// Before anything is copied: write down what is here already.
    async fn begin(&self) -> ConductorResult<()> {
        let steps: &[&str] = if self.exists().await? {
            &[RESUME]
        } else {
            &BEGIN
        };
        let mut con = self.db.pool().acquire().await.map_err(db)?;
        run(&mut con, steps).await.map_err(db)
    }

    /// Whether it once held everything, as somebody who does confirmed.
    async fn complete(&self) -> ConductorResult<bool> {
        let (n,): (i64,) = sqlx::query_as("SELECT complete FROM SpCopy")
            .fetch_one(self.db.pool())
            .await
            .map_err(db)?;
        Ok(n > 0)
    }

    async fn set_complete(&self) -> ConductorResult<()> {
        sqlx::query("UPDATE SpCopy SET complete = 1 WHERE complete = 0")
            .execute(self.db.pool())
            .await
            .map_err(db)?;
        Ok(())
    }

    fn note(self: Arc<Self>, hashes: Vec<Vec<u8>>) {
        let mut noted = self.noted.lock();
        let first = noted.is_empty() && !hashes.is_empty();
        noted.extend(hashes);
        drop(noted);
        if first {
            tokio::spawn(async move {
                tokio::time::sleep(NOTE_AFTER).await;
                if let Err(e) = self.write_notes().await {
                    tracing::warn!(?e, "what was opened could not be written down");
                }
            });
        }
    }

    async fn write_notes(&self) -> ConductorResult<()> {
        let noted = std::mem::take(&mut *self.noted.lock());
        if noted.is_empty() {
            return Ok(());
        }
        let written = async {
            let mut con = self.db.pool().acquire().await?;
            let mut tx = con.begin_with("BEGIN IMMEDIATE").await?;
            for hash in &noted {
                sqlx::query(NOTE).bind(hash).execute(&mut *tx).await?;
            }
            tx.commit().await
        }
        .await;
        if written.is_err() {
            self.noted.lock().extend(noted);
        }
        written.map_err(db)
    }

    /// Remove what was only kept for others. The network may stay open meanwhile.
    async fn remove(&self, own: &[AgentPubKey]) -> ConductorResult<()> {
        self.write_notes().await?;
        let mut con = self.db.pool().acquire().await.map_err(db)?;
        run(&mut con, &PREPARE).await.map_err(db)?;
        for agent in own {
            sqlx::query(OWN)
                .bind(agent.get_raw_36())
                .execute(&mut *con)
                .await
                .map_err(db)?;
        }
        // A change can be about a change.
        while run_counting(&mut con, &MARKS).await.map_err(db)? > 0 {}
        run(&mut con, &[WAITING]).await.map_err(db)?;
        self.sweep(&mut con, PICK_ACTIONS, &DROP_ACTIONS).await?;
        self.sweep(&mut con, PICK_ENTRIES, &DROP_ENTRIES).await
    }

    async fn sweep(
        &self,
        con: &mut SqliteConnection,
        pick: &'static str,
        drop: &'static [&'static str],
    ) -> ConductorResult<()> {
        let mut last = Vec::new();
        loop {
            self.write_notes().await?;
            let step = async {
                let mut tx = con.begin_with("BEGIN IMMEDIATE").await?;
                sqlx::query("DELETE FROM SpGone").execute(&mut *tx).await?;
                sqlx::query(pick)
                    .bind(last.clone())
                    .bind(STEP)
                    .execute(&mut *tx)
                    .await?;
                let (to,): (Option<Vec<u8>>,) = sqlx::query_as("SELECT MAX(hash) FROM SpGone")
                    .fetch_one(&mut *tx)
                    .await?;
                for sql in drop {
                    sqlx::query(*sql).execute(&mut *tx).await?;
                }
                tx.commit().await?;
                sqlx::Result::Ok(to)
            };
            match step.await.map_err(db)? {
                Some(to) => last = to,
                None => return Ok(()),
            }
        }
    }

    /// With the network closed: forget the sums, and give the space back to the phone. What was
    /// noted goes last: until then removing can be done again.
    async fn finish(&self) -> ConductorResult<()> {
        let mut con = self.db.pool().acquire().await.map_err(db)?;
        run(&mut con, &[FORGET_SUMS]).await.map_err(db)?;
        run(&mut con, &[GIVE_BACK]).await.map_err(db)?;
        run(&mut con, &FINISH).await.map_err(db)?;
        run(&mut con, &[SETTLE]).await.map_err(db)
    }

    /// The phone stops helping, with the whole copy or a part of it.
    async fn rest(&self, whole: bool) -> ConductorResult<()> {
        if whole {
            self.set_complete().await?;
        }
        self.write_notes().await?;
        self.settle().await
    }

    /// Fold what was written lately into the database, so its size says what it holds.
    async fn settle(&self) -> ConductorResult<()> {
        let mut con = self.db.pool().acquire().await.map_err(db)?;
        run(&mut con, &[SETTLE]).await.map_err(db)
    }
}

async fn run(con: &mut SqliteConnection, steps: &[&'static str]) -> sqlx::Result<()> {
    if let [only] = steps {
        // Some statements refuse to run inside a transaction.
        sqlx::query(*only).execute(&mut *con).await?;
        return Ok(());
    }
    run_counting(con, steps).await.map(|_| ())
}

async fn run_counting(con: &mut SqliteConnection, steps: &[&'static str]) -> sqlx::Result<u64> {
    let mut tx = con.begin_with("BEGIN IMMEDIATE").await?;
    let mut rows = 0;
    for sql in steps {
        rows += sqlx::query(*sql).execute(&mut *tx).await?.rows_affected();
    }
    tx.commit().await?;
    Ok(rows)
}

impl Conductor {
    /// The cells in public networks: of every enabled app, those that aren't clones (ADR 0065).
    async fn public_cells(&self) -> ConductorResult<Vec<CellId>> {
        let state = self.get_state().await?;
        let cells = state
            .enabled_apps()
            .flat_map(|(_, app)| app.provisioned_cells().map(|(_, cell)| cell));
        Ok(cells.collect())
    }

    /// The public networks this node is in.
    pub async fn public_networks(&self) -> ConductorResult<Vec<DnaHash>> {
        let cells = self.public_cells().await?;
        let networks: HashSet<_> = cells.iter().map(|c| c.dna_hash().clone()).collect();
        Ok(networks.into_iter().collect())
    }

    /// Keep and serve everything of the public networks from now on, or only what is the person's
    /// again. Asking for what is so already costs next to nothing.
    pub async fn help_network(&self, help: bool) -> ConductorResult<()> {
        if self.config.network.target_arc_factor > 0 {
            return Ok(());
        }
        if help {
            for dna_hash in self.public_networks().await? {
                self.help_in(&dna_hash).await?;
            }
            return Ok(());
        }
        let helping = std::mem::take(&mut *self.spaces.copies.helping.lock());
        // Say it everywhere before writing anything: others stop asking at once. One network's
        // trouble doesn't keep the others helping.
        let mut whole = Vec::new();
        let mut result = Ok(());
        for dna_hash in &helping {
            whole.push(self.holds_all_of(dna_hash).await);
            let back = self.holochain_p2p().keep(dna_hash.clone(), Keep::OwnThings);
            result = result.and(back.await.map_err(ConductorError::from));
        }
        for (dna_hash, whole) in helping.iter().zip(whole) {
            if let Some(copy) = self.spaces.copies.get(dna_hash) {
                result = result.and(copy.rest(whole).await);
            }
        }
        result
    }

    async fn help_in(&self, dna_hash: &DnaHash) -> ConductorResult<()> {
        let copies = &self.spaces.copies;
        if copies.helping.lock().contains(dna_hash) {
            if self.holds_all_of(dna_hash).await {
                if let Some(copy) = copies.get(dna_hash) {
                    copy.set_complete().await?;
                }
            }
            return Ok(());
        }
        let copy = match copies.get(dna_hash) {
            Some(copy) => copy,
            None => Arc::new(Copy::open(&self.spaces, dna_hash).await?),
        };
        copy.settle().await?;
        copy.begin().await?;
        let keep = if copy.complete().await? {
            Keep::Everything
        } else {
            Keep::EverythingOnceCompared
        };
        copies.known.lock().insert(dna_hash.clone(), copy);
        copies.helping.lock().insert(dna_hash.clone());
        self.holochain_p2p().keep(dna_hash.clone(), keep).await?;
        Ok(())
    }

    async fn holds_all_of(&self, dna_hash: &DnaHash) -> bool {
        let anywhere = AnyLinkableHash::from(dna_hash_as_entry(dna_hash));
        self.holochain_p2p()
            .authority_for_hash(dna_hash.clone(), anywhere)
            .await
            .unwrap_or(false)
    }

    /// Whether this node holds all of every public network now, so others can rely on it.
    pub async fn holds_everything(&self) -> ConductorResult<bool> {
        let networks = self.public_networks().await?;
        for dna_hash in &networks {
            if !self.holds_all_of(dna_hash).await {
                return Ok(false);
            }
        }
        Ok(!networks.is_empty())
    }

    /// Remove what was only kept for others, in every public network, and stop helping. What the
    /// person wrote or opened stays, and so do all their private chats and events. An app of an
    /// earlier version, which is switched off but still here, has its copy removed too.
    pub async fn remove_copy(self: Arc<Self>) -> ConductorResult<()> {
        self.help_network(false).await?;
        let state = self.get_state().await?;
        for app in state.installed_apps().values() {
            for (_, cell_id) in app.provisioned_cells() {
                self.recall_copy(cell_id.dna_hash()).await?;
                let Some(copy) = self.spaces.copies.get(cell_id.dna_hash()) else {
                    continue;
                };
                let own: Vec<AgentPubKey> = state
                    .installed_apps()
                    .values()
                    .flat_map(|app| app.all_cells())
                    .filter(|cell| cell.dna_hash() == cell_id.dna_hash())
                    .map(|cell| cell.agent_pubkey().clone())
                    .collect();
                copy.remove(&own).await?;
                self.clone().reopen_without(copy, app, cell_id).await?;
            }
        }
        Ok(())
    }

    /// A network remembers what it holds while it is open, so it closes for a moment.
    async fn reopen_without(
        self: Arc<Self>,
        copy: Arc<Copy>,
        app: &InstalledApp,
        cell_id: CellId,
    ) -> ConductorResult<()> {
        let running = app.status == AppStatus::Enabled;
        self.remove_cells(std::slice::from_ref(&cell_id)).await;
        let finished = match copy.write_notes().await {
            Ok(()) => copy.finish().await,
            failed => failed,
        };
        if finished.is_ok() {
            self.spaces.copies.forget(cell_id.dna_hash());
        }
        if running {
            let settings = Self::p2p_config_overrides(&app.manifest);
            self.create_cells_and_startup(std::iter::once(cell_id), settings)
                .await?;
        }
        finished
    }

    /// As a network opens on a phone: whether it holds a copy from an earlier time.
    pub(crate) async fn recall_copy(&self, dna_hash: &DnaHash) -> ConductorResult<()> {
        if self.spaces.copies.get(dna_hash).is_none() {
            let copy = Copy::open(&self.spaces, dna_hash).await?;
            if copy.exists().await? {
                self.spaces
                    .copies
                    .known
                    .lock()
                    .insert(dna_hash.clone(), Arc::new(copy));
            }
        }
        Ok(())
    }
}

/// Any address will do: a node holds all of a network or nothing.
fn dna_hash_as_entry(dna_hash: &DnaHash) -> holo_hash::EntryHash {
    holo_hash::EntryHash::from_raw_36(dna_hash.get_raw_36().to_vec())
}
