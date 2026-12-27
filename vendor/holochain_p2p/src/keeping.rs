//! Social Production patch (ADR 0182): who keeps everything in a network.
//!
//! A node that wants to keep everything says so only once it compared what it holds with another
//! one that does. When a seed starts again and only phones are online, which keep their own
//! things, there is nobody to compare with. It never said so, and the phones found nobody to ask
//! or to tell.

use crate::actor::Keep;
use holo_hash::DnaHash;
use kitsune2_api::*;
use std::collections::{HashMap, HashSet};
use std::sync::{Arc, Mutex, Weak};
use std::time::{Duration, Instant};

/// Under which gossip remembers how far a peer told this node what is new (`kitsune2_gossip`,
/// `K2PeerMetaStore::new_ops_bookmark`).
pub(crate) const NEWS: &str = "gossip:new_ops_bookmark";

/// How often to look, and how long the usual way gets first.
const LOOK_EVERY: Duration = Duration::from_secs(5);
const USUAL_WAY: Duration = Duration::from_secs(20);

/// How long a round of gossip that began before the choice may still run (`roundTimeoutMs`, and some
/// more).
const OLD_ROUNDS: Duration = Duration::from_secs(90);
/// A post that never arrives or can't be checked doesn't hold the node up longer than this.
const WAIT_FOR_ALL: Duration = Duration::from_secs(300);

/// What was chosen for one network.
#[derive(Debug)]
struct Choice {
    keep: Keep,
    at: Instant,
    /// It began to keep everything while the network was open, and doesn't have all of it yet.
    filling: bool,
    /// While filling: when a round of gossip found nothing missing among what is older.
    compared: Option<Instant>,
    /// While filling: what arrived and isn't stored yet.
    arriving: HashSet<OpId>,
}

/// What this node keeps of each network.
#[derive(Clone, Debug)]
pub(crate) struct Kept {
    /// `target_arc_factor`: whether it keeps everything unless told otherwise.
    usually_all: bool,
    chosen: Arc<Mutex<HashMap<DnaHash, Choice>>>,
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
            Some(choice) => choice.keep,
            None if self.usually_all => Keep::Everything,
            None => Keep::OwnThings,
        }
    }

    pub(crate) fn choose(&self, dna_hash: DnaHash, keep: Keep) {
        let begins = self.of(&dna_hash) == Keep::OwnThings
            && matches!(keep, Keep::Everything | Keep::EverythingOnceCompared);
        let choice = Choice {
            keep,
            at: Instant::now(),
            filling: begins,
            compared: None,
            arriving: HashSet::new(),
        };
        let mut chosen = self.chosen.lock().expect("poisoned");
        chosen.insert(dna_hash, choice);
    }

    /// Whether to remember how far a peer told this node what is new. While it keeps only its own
    /// things a peer names nothing, and says it is up to date all the same: what was written in
    /// that time would be missed later, and gossip's comparison leaves out the last half an hour.
    /// Without this memory a peer names everything since then again.
    pub(crate) fn remembers_news(&self, dna_hash: &DnaHash) -> bool {
        match self.chosen.lock().expect("poisoned").get(dna_hash) {
            None => self.usually_all,
            Some(choice) => match choice.keep {
                Keep::Private => true,
                Keep::OwnThings => false,
                _ => choice.at.elapsed() > OLD_ROUNDS,
            },
        }
    }

    /// Gossip says that nothing older is missing. True when the node has to wait for the rest.
    pub(crate) fn has_to_wait(&self, dna_hash: &DnaHash) -> bool {
        let mut chosen = self.chosen.lock().expect("poisoned");
        let Some(choice) = chosen.get_mut(dna_hash).filter(|c| c.filling) else {
            return false;
        };
        choice.compared.get_or_insert_with(Instant::now);
        true
    }

    fn compared(&self, dna_hash: &DnaHash) -> Option<Instant> {
        let chosen = self.chosen.lock().expect("poisoned");
        chosen.get(dna_hash).and_then(|c| c.compared)
    }

    fn filled(&self, dna_hash: &DnaHash) {
        let mut chosen = self.chosen.lock().expect("poisoned");
        if let Some(choice) = chosen.get_mut(dna_hash) {
            choice.filling = false;
            choice.compared = None;
            choice.arriving = HashSet::new();
        }
    }

    pub(crate) fn is_filling(&self, dna_hash: &DnaHash) -> bool {
        let chosen = self.chosen.lock().expect("poisoned");
        chosen.get(dna_hash).is_some_and(|c| c.filling)
    }

    /// These arrived, and still have to be checked and stored.
    pub(crate) fn arrived(&self, dna_hash: &DnaHash, ops: impl IntoIterator<Item = OpId>) {
        let mut chosen = self.chosen.lock().expect("poisoned");
        if let Some(choice) = chosen.get_mut(dna_hash).filter(|c| c.filling) {
            choice.arriving.extend(ops);
        }
    }

    /// These are stored.
    pub(crate) fn stored<'a>(&self, dna_hash: &DnaHash, ops: impl IntoIterator<Item = &'a OpId>) {
        let mut chosen = self.chosen.lock().expect("poisoned");
        if let Some(choice) = chosen.get_mut(dna_hash).filter(|c| c.filling) {
            for op in ops {
                choice.arriving.remove(op);
            }
        }
    }

    fn arriving(&self, dna_hash: &DnaHash) -> HashSet<OpId> {
        let chosen = self.chosen.lock().expect("poisoned");
        let choice = chosen.get(dna_hash);
        choice.map(|c| c.arriving.clone()).unwrap_or_default()
    }
}

/// What was named by others and isn't stored yet.
async fn on_the_way(space: &DynSpace, kept: &Kept, dna_hash: &DnaHash) -> K2Result<HashSet<OpId>> {
    let asked_for = space.fetch().get_state_summary().await?.pending_requests;
    let mut all = kept.arriving(dna_hash);
    all.extend(asked_for.into_keys());
    Ok(all)
}

/// What a peer said earlier about how far this node is, from when it kept only its own things.
pub(crate) async fn forget_news(space: &DynSpace) -> K2Result<()> {
    let store = space.peer_meta_store();
    for peer in store.get_all_by_key(NEWS.into()).await?.into_keys() {
        store.delete(peer, NEWS.into()).await?;
    }
    Ok(())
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

/// Say that `agent` keeps everything once it is so: after what was named to it is stored, or once
/// peers are online and none of them keeps everything. With nobody online it says nothing, so a
/// computer that starts without a network doesn't take its old copy for all there is.
pub(crate) async fn say_when_it_is_so(
    space: Weak<dyn Space>,
    agent: DynLocalAgent,
    kept: Kept,
    dna_hash: DnaHash,
) {
    let mut since = Some(Instant::now());
    let mut waiting_for: Option<HashSet<OpId>> = None;
    loop {
        tokio::time::sleep(LOOK_EVERY).await;
        let Some(space) = space.upgrade() else {
            return;
        };
        let here = space.local_agent_store().get_all().await;
        if !here.is_ok_and(|all| all.iter().any(|a| a.agent() == agent.agent())) {
            return;
        }
        if let Some(at) = kept.compared(&dna_hash) {
            let Ok(coming) = on_the_way(&space, &kept, &dna_hash).await else {
                continue;
            };
            let named = waiting_for.get_or_insert_with(|| coming.clone());
            named.retain(|op| coming.contains(op));
            let late = at.elapsed() > WAIT_FOR_ALL;
            if late {
                tracing::warn!(missing = named.len(), "some of the network never arrived");
            }
            if named.is_empty() || late {
                say(&agent, &kept, &dna_hash);
            }
            continue;
        }
        waiting_for = None;
        let waiting = kept.of(&dna_hash) == Keep::Everything
            && agent.get_tgt_storage_arc() == DhtArc::FULL
            && agent.get_cur_storage_arc() == DhtArc::Empty;
        if !waiting {
            since = None;
            continue;
        }
        if since.get_or_insert_with(Instant::now).elapsed() < USUAL_WAY {
            continue;
        }
        if matches!(only_light_peers(&space).await, Ok(true)) {
            tracing::info!(agent = ?agent.agent(), "nobody else keeps everything: serving it");
            say(&agent, &kept, &dna_hash);
        }
    }
}

fn say(agent: &DynLocalAgent, kept: &Kept, dna_hash: &DnaHash) {
    kept.filled(dna_hash);
    agent.set_cur_storage_arc(DhtArc::FULL);
    // It may have been told to go back to its own things just now.
    if agent.get_tgt_storage_arc() != DhtArc::FULL {
        agent.set_cur_storage_arc(DhtArc::Empty);
    }
    agent.invoke_cb();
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

#[cfg(test)]
mod tests {
    use super::*;

    fn network() -> DnaHash {
        DnaHash::from_raw_36(vec![0; 36])
    }

    #[test]
    fn a_phone_that_begins_to_help_waits_for_what_was_named() {
        let kept = Kept::new(0);
        assert!(!kept.remembers_news(&network()));
        for keep in [Keep::Everything, Keep::EverythingOnceCompared] {
            kept.choose(network(), Keep::OwnThings);
            kept.choose(network(), keep);
            assert!(!kept.remembers_news(&network()), "an old round may still end");
            assert!(kept.compared(&network()).is_none());
            assert!(kept.has_to_wait(&network()));
            assert!(kept.compared(&network()).is_some());

            let op = OpId::from(bytes::Bytes::from_static(b"op"));
            kept.arrived(&network(), [op.clone()]);
            assert_eq!(kept.arriving(&network()).len(), 1);
            kept.stored(&network(), [&op]);
            assert!(kept.arriving(&network()).is_empty());

            kept.filled(&network());
            assert!(!kept.has_to_wait(&network()));
        }
    }

    #[test]
    fn computers_and_private_chats_go_the_usual_way() {
        let computer = Kept::new(1);
        assert!(computer.remembers_news(&network()));
        assert!(!computer.has_to_wait(&network()));
        let phone = Kept::new(0);
        phone.choose(network(), Keep::Private);
        assert!(phone.remembers_news(&network()));
        assert!(!phone.has_to_wait(&network()));
    }
}
