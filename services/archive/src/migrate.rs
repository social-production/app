//! Moving one cell's own records into its counterpart on a new network (ADR 0131), as the
//! seed does for each hosted account and a desktop does on the first start of a new version.
//!
//! Stateless, so it can simply run again on every start: it exports the whole old chain, asks
//! the new network which records already moved (their proof links answer, the person's own
//! included), and imports only the rest. What still waits on someone else's migration is
//! counted and tried again next time.
//!
//! A person's records are on each of their devices' chains (ADR 0175), and a lost one never comes
//! back for its own. So a device also moves what the others wrote, unless they are here already,
//! and notes which of its person's records are on other chains now (ADR 0188).

use holochain_types::prelude::*;
use serde::{Deserialize, Serialize};

use crate::carry::{chain_of, devices_of};
use crate::importing::{import_export, resolve, Done, Export, ExportPage, Moving, RESOLVE_CHUNK};
use crate::Calls;

const EXPORT_PAGE: u32 = 100;

/// What one run did for one cell.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize)]
pub struct CellReport {
    /// Records written on the new network in this run.
    pub moved: usize,
    /// Records an earlier run already moved.
    pub already: usize,
    /// Records pointing at something nobody has moved yet; tried again next run.
    pub waiting: usize,
    /// Records with nothing to carry over (genesis, capability grants).
    pub dropped: usize,
    /// Records the new network refused.
    pub refused: usize,
    /// Why it refused the first of them.
    pub why: Option<String>,
}

impl CellReport {
    pub fn add(&mut self, one: &Self) {
        self.moved += one.moved;
        self.already += one.already;
        self.waiting += one.waiting;
        self.dropped += one.dropped;
        self.refused += one.refused;
        self.why = self.why.take().or_else(|| one.why.clone());
    }

    /// Nothing is left to move.
    #[must_use]
    pub fn finished(&self) -> bool {
        self.waiting == 0 && self.refused == 0
    }
}

/// Move the own records of `old` (on the old network, through `from`) into `new` (through
/// `to`; the same agent), and those of the person's devices that aren't in `new`. Safe to repeat.
pub async fn migrate_cell(
    from: &impl Calls,
    old: &CellId,
    to: &impl Calls,
    new: &CellId,
    moving: &mut Moving,
) -> anyhow::Result<CellReport> {
    let mut chains = vec![export_all(from, old).await?];
    let me = person_of(from, old).await?;
    let here = devices_of(to, new, &me).await;
    for device in devices_of(from, old, &me).await {
        if &device != old.agent_pubkey() && !here.contains(&device) {
            chains.push(chain_of(from, old, &device).await?);
        }
    }
    let mut report = CellReport::default();
    moving.fresh.clear();
    let mut elsewhere = Vec::new();
    let mut first = true;
    loop {
        let mut round = CellReport::default();
        for (i, chain) in chains.iter().enumerate() {
            let done = import_export(to, new, chain, moving).await?;
            round.add(&done.report);
            // This device's own are on its own chain, unless somebody carried them first.
            elsewhere.extend(done.already.iter().map(|(_, n)| n.clone()));
            if i > 0 {
                elsewhere.extend(done.moved.iter().map(|(_, n)| n.clone()));
            }
            learn(moving, done);
        }
        let progress = round.moved > 0;
        report.moved += round.moved;
        if first {
            report.already = round.already;
        }
        (report.waiting, report.dropped) = (round.waiting, round.dropped);
        (report.refused, report.why) = (round.refused, round.why);
        first = false;
        // One device's records point at another's.
        if !progress || round.waiting == 0 || chains.len() == 1 {
            break;
        }
    }
    let noted: Vec<ActionHash> = from.call(old, "health", "carried_here", ()).await?;
    let noted = resolve(to, new, noted).await?;
    elsewhere.extend(noted.into_iter().map(|(_, n)| n));
    note(to, new, elsewhere).await?;
    report.waiting += move_notes(from, old, to, new, moving).await?;
    Ok(report)
}

/// Remember what one chain's move told, for the networks that can't ask this one.
pub(crate) fn learn(moving: &mut Moving, done: Done) {
    moving
        .fresh
        .extend(done.moved.iter().map(|(_, n)| n.clone()));
    if moving.private {
        moving.known.extend(done.already);
        moving.known.extend(done.moved);
    }
}

async fn person_of(from: &impl Calls, old: &CellId) -> anyhow::Result<AgentPubKey> {
    let device = old.agent_pubkey().clone();
    from.call(old, "health", "person_of", device).await
}

/// Note which of the person's records are on other chains here (`health::note_carried`).
async fn note(to: &impl Calls, new: &CellId, mut records: Vec<ActionHash>) -> anyhow::Result<()> {
    records.sort();
    records.dedup();
    for chunk in records.chunks(RESOLVE_CHUNK) {
        let _: usize = to
            .call(new, "health", "note_carried", chunk.to_vec())
            .await?;
    }
    Ok(())
}

#[derive(Serialize, Deserialize, Debug)]
struct Note {
    kind: String,
    scope: Vec<u8>,
    value: Vec<u8>,
    at: Option<Timestamp>,
}

#[derive(Serialize, Debug)]
struct NoteBatch<'a> {
    notes: Vec<Note>,
    known: &'a [(ActionHash, ActionHash)],
    unmoved: crate::Unmoved,
}

/// The person's sealed notes, which only their own device can write again. Returns how many name
/// something nobody has moved.
async fn move_notes(
    from: &impl Calls,
    old: &CellId,
    to: &impl Calls,
    new: &CellId,
    moving: &Moving,
) -> anyhow::Result<usize> {
    let notes: Vec<Note> = from.call(old, "health", "own_notes", ()).await?;
    if notes.is_empty() {
        return Ok(0);
    }
    let batch = NoteBatch {
        notes,
        known: &moving.known(),
        unmoved: moving.unmoved,
    };
    to.call(new, "migrate", "import_notes", batch).await
}

async fn export_all(from: &impl Calls, old: &CellId) -> anyhow::Result<Export> {
    let page = |from_seq| ExportPage {
        from: from_seq,
        limit: EXPORT_PAGE,
    };
    let mut export: Export = from.call(old, "migrate", "export_own", page(0)).await?;
    while let Some(next) = export.next {
        let more: Export = from.call(old, "migrate", "export_own", page(next)).await?;
        export.records.extend(more.records);
        export.next = more.next;
    }
    Ok(export)
}
