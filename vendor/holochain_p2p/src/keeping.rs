//! Social Production patch (ADR 0182): who keeps everything in a network.
//!
//! A node that wants to keep everything says so only once it compared what it holds with another
//! one that does. When a seed starts again and only phones are online, which keep their own
//! things, there is nobody to compare with. It never said so, and the phones found nobody to ask
//! or to tell.

use crate::actor::Keep;
use holo_hash::DnaHash;
use kitsune2_api::*;
use std::collections::HashMap;
use std::sync::{Arc, Mutex, Weak};
use std::time::Duration;

/// How often to look, and how long the usual way gets first.
const LOOK_EVERY: Duration = Duration::from_secs(5);
const USUAL_WAY: Duration = Duration::from_secs(20);

/// What this node keeps of each network.
#[derive(Clone, Debug)]
pub(crate) struct Kept {
    /// `target_arc_factor`: whether it keeps everything unless told otherwise.
    usually_all: bool,
    chosen: Arc<Mutex<HashMap<DnaHash, Keep>>>,
}

impl Kept {
    pub(crate) fn new(target_arc_factor: u32) -> Self {
        Self {
            usually_all: target_arc_factor > 0,
            chosen: Arc::default(),
        }
    }

    pub(crate) fn of(&self, dna_hash: &DnaHash) -> Keep {
        let chosen = self.chosen.lock().expect("poisoned");
        match chosen.get(dna_hash) {
            Some(keep) => *keep,
            None if self.usually_all => Keep::Everything,
            None => Keep::OwnThings,
        }
    }

    pub(crate) fn choose(&self, dna_hash: DnaHash, keep: Keep) {
        self.chosen.lock().expect("poisoned").insert(dna_hash, keep);
    }
}

/// Keep everything from now on, or stop saying so.
pub(crate) fn set(agent: &DynLocalAgent, keep: Keep) {
    let keep = keep != Keep::OwnThings;
    let target = if keep { DhtArc::FULL } else { DhtArc::Empty };
    if agent.get_tgt_storage_arc() == target {
        return;
    }
    agent.set_tgt_storage_arc_hint(target);
    if !keep {
        agent.set_cur_storage_arc(DhtArc::Empty);
        agent.invoke_cb();
    }
}

/// Say that `agent` keeps everything once peers are online and none of them does. With nobody
/// online it says nothing, so a computer that starts without a network doesn't take its old copy
/// for all there is.
pub(crate) async fn serve_when_nobody_does(
    space: Weak<dyn Space>,
    agent: DynLocalAgent,
    kept: Kept,
    dna_hash: DnaHash,
) {
    let mut since = Some(tokio::time::Instant::now());
    loop {
        tokio::time::sleep(LOOK_EVERY).await;
        let Some(space) = space.upgrade() else {
            return;
        };
        let here = space.local_agent_store().get_all().await;
        if !here.is_ok_and(|all| all.iter().any(|a| a.agent() == agent.agent())) {
            return;
        }
        let waiting = kept.of(&dna_hash) == Keep::Everything
            && agent.get_tgt_storage_arc() == DhtArc::FULL
            && agent.get_cur_storage_arc() == DhtArc::Empty;
        if !waiting {
            since = None;
            continue;
        }
        if since
            .get_or_insert_with(tokio::time::Instant::now)
            .elapsed()
            < USUAL_WAY
        {
            continue;
        }
        if matches!(only_light_peers(&space).await, Ok(true)) {
            tracing::info!(agent = ?agent.agent(), "nobody else keeps everything: serving it");
            agent.set_cur_storage_arc(DhtArc::FULL);
            agent.invoke_cb();
        }
    }
}

/// Whether others are online, and none of them keeps everything.
async fn only_light_peers(space: &DynSpace) -> K2Result<bool> {
    let own = space.local_agent_store().get_all().await?;
    let now = Timestamp::now();
    let mut anyone = false;
    for info in space.peer_store().get_all().await? {
        let Some(url) = info.url.clone() else {
            continue;
        };
        let gone = info.is_tombstone || info.expires_at < now;
        if gone || own.iter().any(|agent| agent.agent() == &info.agent) {
            continue;
        }
        if space
            .peer_meta_store()
            .get_unresponsive(url)
            .await?
            .is_some()
        {
            continue;
        }
        if info.storage_arc != DhtArc::Empty {
            return Ok(false);
        }
        anyone = true;
    }
    Ok(anyone)
}
