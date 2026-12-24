//! Carrying everyone else's records across an update (ADR 0146), so nothing waits on people
//! who never come back. Run after `migrate_cell` has moved one's own records, with the same
//! old and new cells.
//!
//! It walks outwards from one's own chain: every person a record names or points at, and
//! everyone who linked from what it points at, has their chains read on the old network (a
//! person's are their devices', ADR 0175) and written on the new one as carried copies. Records already moved (by their author or an
//! earlier carrier) are skipped, so it is safe to repeat and cheap once everyone has moved.
//! Records that point at something not yet carried wait for the next pass.
//!
//! Who carries what: the always-on nodes (the seed's and desktops' archivists, which already
//! keep everything public) carry every public network they hold; a person's own devices carry
//! only private chats and private projects, which nobody outside them holds
//! ([`members_only`]).

use std::collections::{BTreeSet, VecDeque};

use holochain_types::prelude::*;
use serde::Serialize;

use crate::importing::{import_export, resolve, Export, Moving};
use crate::migrate::learn;
use crate::{Calls, CellReport};

const PAGE: u32 = 100;
/// How many people one run reaches at most; the rest wait for the next start.
const PEOPLE_MAX: usize = 5_000;
/// Passes over the people with records still waiting on each other's.
const PASSES: usize = 3;
/// Looks, five seconds apart, for others' moves still arriving.
const SETTLE_ROUNDS: usize = 24;
const BASES_CHUNK: usize = 200;

/// A network only its members hold, so each member's own device carries it: every chat (the
/// conversation role) and every private project or event (its seed says so, ADR 0061).
/// Everything else is public and the always-on nodes carry it.
#[must_use]
pub fn members_only(role: &str, network_seed: &str) -> bool {
    role == "conversation" || sp_event::Audience::of_seed(network_seed).is_private()
}

#[derive(Serialize, Debug)]
struct ChainPage {
    author: AgentPubKey,
    from: u32,
    limit: u32,
}

/// Carry everyone reachable from `old`'s own records, and from `start`, into `new`. The
/// report counts their records (one's own show up as `already`). An archivist, which writes
/// nothing of its own, starts from everyone in the directory ([`everyone`]).
pub async fn carry_cell(
    from: &impl Calls,
    old: &CellId,
    to: &impl Calls,
    new: &CellId,
    start: &[AgentPubKey],
    moving: &mut Moving,
) -> anyhow::Result<CellReport> {
    let mut seen: BTreeSet<AgentPubKey> = BTreeSet::new();
    let mut queue: VecDeque<AgentPubKey> = VecDeque::from([old.agent_pubkey().clone()]);
    seen.insert(old.agent_pubkey().clone());
    for person in start {
        if seen.insert(person.clone()) {
            queue.push_back(person.clone());
        }
    }
    let mut chains: Vec<Export> = Vec::new();
    while let Some(author) = queue.pop_front() {
        let chain = chain_of(from, old, &author).await.ok();
        let chain = chain.filter(|c| !c.records.is_empty());
        let found = match &chain {
            Some(chain) => around(from, old, chain).await,
            None => devices_of(from, old, &author).await,
        };
        for person in found {
            if seen.len() < PEOPLE_MAX && seen.insert(person.clone()) {
                queue.push_back(person);
            }
        }
        if &author != old.agent_pubkey() {
            chains.extend(chain);
        }
    }
    settled(to, new, &chains).await?;
    let mut report = CellReport::default();
    for pass in 0..PASSES {
        let mut still = Vec::new();
        for chain in chains {
            let done = import_export(to, new, &chain, moving).await?;
            let retry = done.report.waiting > 0 && pass + 1 < PASSES;
            add(&mut report, &done.report, pass == 0, !retry);
            learn(moving, done);
            if retry {
                still.push(chain);
            }
        }
        if still.is_empty() {
            break;
        }
        chains = still;
    }
    Ok(report)
}

/// Wait until what others moved just now can be seen here, or it would be carried a second time. A
/// seed carries everything public right after the accounts it hosts moved their own.
async fn settled(to: &impl Calls, new: &CellId, chains: &[Export]) -> anyhow::Result<()> {
    let records = chains.iter().flat_map(|c| &c.records);
    let all: Vec<ActionHash> = records.map(|r| r.action_address().clone()).collect();
    let mut before = None;
    for _ in 0..SETTLE_ROUNDS {
        let moved = resolve(to, new, all.clone()).await?.len();
        if before == Some(moved) {
            break;
        }
        before = Some(moved);
        tokio::time::sleep(std::time::Duration::from_secs(5)).await;
    }
    Ok(())
}

/// Everyone with a profile in the old `directory`: where an archivist starts carrying.
pub async fn everyone(from: &impl Calls, directory: &CellId) -> Vec<AgentPubKey> {
    from.call(directory, "identity", "list_people", ())
        .await
        .unwrap_or_default()
}

/// Everyone `chain`'s records name, and everyone who wrote around what they point at.
async fn around(from: &impl Calls, old: &CellId, chain: &Export) -> Vec<AgentPubKey> {
    let (mut found, bases) = named(&chain.records);
    for chunk in bases.chunks(BASES_CHUNK) {
        let more: Vec<AgentPubKey> = from
            .call(old, "migrate", "link_authors", chunk.to_vec())
            .await
            .unwrap_or_default();
        found.extend(more);
    }
    found
}

/// The devices a person writes with: their own key has no chain (ADR 0175).
pub(crate) async fn devices_of(
    from: &impl Calls,
    old: &CellId,
    person: &AgentPubKey,
) -> Vec<AgentPubKey> {
    from.call(old, "health", "devices_of", person.clone())
        .await
        .unwrap_or_default()
}

pub(crate) async fn chain_of(
    from: &impl Calls,
    old: &CellId,
    author: &AgentPubKey,
) -> anyhow::Result<Export> {
    let page = |from_seq| ChainPage {
        author: author.clone(),
        from: from_seq,
        limit: PAGE,
    };
    let mut chain: Export = from.call(old, "migrate", "chain_of", page(0)).await?;
    while let Some(next) = chain.next {
        let more: Export = from.call(old, "migrate", "chain_of", page(next)).await?;
        chain.records.extend(more.records);
        chain.next = more.next;
    }
    Ok(chain)
}

/// The people `records` name and the hashes they point at (links' bases and targets, and
/// every hash inside an entry or a tag).
fn named(records: &[Record]) -> (Vec<AgentPubKey>, Vec<AnyLinkableHash>) {
    let mut people = Vec::new();
    let mut bases = BTreeSet::new();
    let mut take = |raw: &[u8]| match sp_migrate::Kind::of(raw) {
        Some(sp_migrate::Kind::Agent) => people.push(AgentPubKey::from_raw_39(raw.to_vec())),
        Some(sp_migrate::Kind::Action | sp_migrate::Kind::Entry) => {
            bases.insert(AnyLinkableHash::from_raw_39(raw.to_vec()));
        }
        _ => {}
    };
    for record in records {
        if let ActionData::CreateLink(l) = &record.action().data {
            take(l.base_address.get_raw_39());
            take(l.target_address.get_raw_39());
            scan(&l.tag.0, &mut take);
        }
        if let Some(Entry::App(bytes)) = record.entry().as_option() {
            scan(bytes.bytes(), &mut take);
        }
    }
    (people, bases.into_iter().collect())
}

/// Every 39-byte hash inside `bytes`.
fn scan(bytes: &[u8], take: &mut impl FnMut(&[u8])) {
    let mut at = 0;
    while at + sp_migrate::HASH_LEN <= bytes.len() {
        let window = &bytes[at..at + sp_migrate::HASH_LEN];
        if sp_migrate::Kind::of(window).is_some() {
            take(window);
            at += sp_migrate::HASH_LEN;
        } else {
            at += 1;
        }
    }
}

/// Moves add up over passes. Records moved in an earlier pass come back as `already`, so only
/// the first pass's count; what waits counts once a chain is not tried again.
fn add(total: &mut CellReport, done: &CellReport, first: bool, last: bool) {
    total.moved += done.moved;
    total.dropped += done.dropped;
    total.refused += done.refused;
    total.why = total.why.take().or_else(|| done.why.clone());
    if first {
        total.already += done.already;
    }
    if last {
        total.waiting += done.waiting;
    }
}
