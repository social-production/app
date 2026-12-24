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
pub(crate) struct ExportPage {
    pub(crate) from: u32,
    pub(crate) limit: u32,
}

#[derive(Deserialize, Debug)]
pub(crate) struct Export {
    pub(crate) dna: DnaHash,
    pub(crate) zomes: Vec<String>,
    pub(crate) records: Vec<Record>,
    pub(crate) next: Option<u32>,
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
    import_export(to, new, &export).await
}

/// Write `export`'s records into `new`, skipping what already moved there. The records are
/// one person's chain, their own or someone else's being carried (ADR 0146).
pub(crate) async fn import_export(
    to: &impl Calls,
    new: &CellId,
    export: &Export,
) -> anyhow::Result<CellReport> {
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
    let groups = keep_proofs_with_records(left, &export.zomes);
    let mut chunk: Vec<Vec<Record>> = Vec::new();
    for group in groups {
        chunk.push(group);
        if chunk.iter().map(Vec::len).sum::<usize>() >= IMPORT_CHUNK {
            import_chunk(to, new, &export.zomes, &chunk, &known, &mut report).await;
            chunk.clear();
        }
    }
    if !chunk.is_empty() {
        import_chunk(to, new, &export.zomes, &chunk, &known, &mut report).await;
    }
    Ok(report)
}

/// `MigratedFrom` is the health zome's second entry type (`migrate_proof::ENTRY_INDEX`).
const PROOF_ENTRY_INDEX: u8 = 1;

/// Records in groups that are never split between imports: a record that came from an even
/// older network travels with the proof right before it on its chain (ADR 0131).
fn keep_proofs_with_records(records: Vec<Record>, zomes: &[String]) -> Vec<Vec<Record>> {
    let is_proof = |r: &Record| match &r.action().data {
        ActionData::Create(c) => matches!(&c.entry_type, EntryType::App(d)
            if zomes.get(usize::from(d.zome_index.0)).is_some_and(|z| z == "health")
                && d.entry_index.0 == PROOF_ENTRY_INDEX),
        _ => false,
    };
    let mut groups: Vec<Vec<Record>> = Vec::new();
    let mut open_proof: Option<u32> = None;
    for record in records {
        let seq = record.action().action_seq();
        match (open_proof, groups.last_mut()) {
            (Some(at), Some(last)) if at + 1 == seq => last.push(record.clone()),
            _ => groups.push(vec![record.clone()]),
        }
        open_proof = is_proof(&record).then_some(seq);
    }
    groups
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

/// Import `groups` in one call; if the new network refuses one of them the whole call is
/// undone, so try them one group at a time and count the refused.
async fn import_chunk(
    to: &impl Calls,
    new: &CellId,
    zomes: &[String],
    groups: &[Vec<Record>],
    known: &[(Vec<u8>, Vec<u8>)],
    report: &mut CellReport,
) {
    let batch = |records| ImportBatch {
        zomes,
        records,
        known,
    };
    let records: Vec<Record> = groups.concat();
    let all: anyhow::Result<ImportReport> =
        to.call(new, "migrate", "import_own", batch(&records)).await;
    if let Ok(done) = all {
        add(report, &done);
        return;
    }
    for one in groups.iter().map(Vec::as_slice) {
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
