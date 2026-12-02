//! Moving one cell's own records into its counterpart on a new network (ADR 0131), as the
//! seed does for each hosted account and a desktop does on the first start of a new version.
//!
//! Stateless, so it can simply run again on every start: it exports the whole old chain, asks
//! the new network which records already moved (their proof links answer, the person's own
//! included), and imports only the rest. What still waits on someone else's migration is
//! counted and tried again next time.

use holochain_types::prelude::*;
use serde::{Deserialize, Serialize};

use crate::Calls;

const EXPORT_PAGE: u32 = 100;
const RESOLVE_CHUNK: usize = 100;
const IMPORT_CHUNK: usize = 25;

#[derive(Serialize, Debug)]
struct ExportPage {
    from: u32,
    limit: u32,
}

#[derive(Deserialize, Debug)]
struct Export {
    dna: DnaHash,
    zomes: Vec<String>,
    records: Vec<Record>,
    next: Option<u32>,
}

#[derive(Serialize, Debug)]
struct ImportBatch<'a> {
    zomes: &'a [String],
    records: &'a [Record],
    known: &'a [(Vec<u8>, Vec<u8>)],
}

#[derive(Deserialize, Debug)]
struct ImportReport {
    moved: Vec<(ActionHash, ActionHash)>,
    waiting: Vec<ActionHash>,
    dropped: u32,
}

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
    /// Records the new network refused (until the launch integrity, ADR 0131: time rules).
    pub refused: usize,
}

/// Move the own records of `old` (on the old network, through `from`) into `new` (through
/// `to`; the same agent). Safe to repeat.
pub async fn migrate_cell(
    from: &impl Calls,
    old: &CellId,
    to: &impl Calls,
    new: &CellId,
) -> anyhow::Result<CellReport> {
    let export = export_all(from, old).await?;
    let mut report = CellReport::default();
    let mut left = Vec::new();
    for chunk in export.records.chunks(RESOLVE_CHUNK) {
        let hashes: Vec<ActionHash> = chunk.iter().map(|r| r.action_address().clone()).collect();
        let moved: Vec<Option<ActionHash>> = to.call(new, "migrate", "resolve", hashes).await?;
        for (record, moved) in chunk.iter().zip(moved) {
            match moved {
                Some(_) => report.already += 1,
                None => left.push(record.clone()),
            }
        }
    }
    let known = vec![(
        export.dna.get_raw_39().to_vec(),
        new.dna_hash().get_raw_39().to_vec(),
    )];
    for chunk in left.chunks(IMPORT_CHUNK) {
        import_chunk(to, new, &export.zomes, chunk, &known, &mut report).await;
    }
    Ok(report)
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

/// Import `records` in one call; if the new network refuses one of them the whole call is
/// undone, so try them one at a time and count the refused.
async fn import_chunk(
    to: &impl Calls,
    new: &CellId,
    zomes: &[String],
    records: &[Record],
    known: &[(Vec<u8>, Vec<u8>)],
    report: &mut CellReport,
) {
    let batch = |records| ImportBatch {
        zomes,
        records,
        known,
    };
    let all: anyhow::Result<ImportReport> =
        to.call(new, "migrate", "import_own", batch(records)).await;
    if let Ok(done) = all {
        add(report, &done);
        return;
    }
    for one in records.chunks(1) {
        let single: anyhow::Result<ImportReport> =
            to.call(new, "migrate", "import_own", batch(one)).await;
        match single {
            Ok(done) => add(report, &done),
            Err(_) => report.refused += 1,
        }
    }
}

fn add(report: &mut CellReport, done: &ImportReport) {
    report.moved += done.moved.len();
    report.waiting += done.waiting.len();
    report.dropped += usize::try_from(done.dropped).unwrap_or(usize::MAX);
}
