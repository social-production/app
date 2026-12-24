//! Writing one old chain's records into a new network (`migrate` zome's `import_own`), a few at a
//! time.

use std::collections::{BTreeMap, BTreeSet};

use holochain_types::prelude::*;
use migrate_proof::Start;
use serde::{Deserialize, Serialize};

use crate::{Calls, CellReport, Left};

pub(crate) const RESOLVE_CHUNK: usize = 100;
const IMPORT_CHUNK: usize = 25;

#[derive(Serialize, Debug)]
pub(crate) struct ExportPage {
    pub(crate) from: u32,
    pub(crate) limit: u32,
}

/// One chain on the old network.
#[derive(Deserialize, Debug)]
pub(crate) struct Export {
    pub(crate) zomes: Vec<String>,
    pub(crate) records: Vec<Record>,
    pub(crate) start: Option<Start>,
    pub(crate) next: Option<u32>,
}

/// What to do with a record that points at something nobody has moved (the zome's `Unmoved`).
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize)]
pub enum Unmoved {
    /// Leave it for a later start.
    #[default]
    Wait,
    /// Move it if only its text names such a thing.
    KeepText,
    /// Move it as it is.
    Keep,
}

/// From this many days after the update on, records are moved whatever they point at: the old
/// network goes after 30, and with it all that waits.
const PATIENCE_DAYS: i64 = 20;

impl Unmoved {
    /// For a network of the app's `role`, `days` after the new version was installed. `last` is
    /// this start's last round, when all that could move by itself has.
    #[must_use]
    pub fn now(role: &str, days: i64, last: bool) -> Self {
        match (days >= PATIENCE_DAYS, last) {
            (true, true) => Self::Keep,
            // A project's listing names it in text, and is worth nothing without.
            (_, true) if role != "directory" => Self::KeepText,
            _ => Self::Wait,
        }
    }
}

/// What a move learns in one network that others need.
#[derive(Debug, Default)]
pub struct Moving {
    pub unmoved: Unmoved,
    /// The network being moved is a private one ([`crate::members_only`]).
    pub private: bool,
    /// Old → new in private chats and projects. Only their members can look there, and a service's
    /// booking names the message it answers.
    pub known: Vec<(ActionHash, ActionHash)>,
    /// What stays behind (`left_behind`).
    pub leave: Left,
    /// Written in the last network moved: private chats have people to tell (`invite_again`).
    pub fresh: Vec<ActionHash>,
}

impl Moving {
    /// Old → new for one call. What stays behind is named as it was, so that nothing waits for it.
    pub(crate) fn known(&self) -> Vec<(ActionHash, ActionHash)> {
        let stays = self.leave.records.iter().map(|h| (h.clone(), h.clone()));
        self.known.iter().cloned().chain(stays).collect()
    }
}

#[derive(Serialize, Debug)]
struct ImportBatch<'a> {
    zomes: &'a [String],
    records: &'a [Record],
    start: Option<&'a Start>,
    known: &'a [(ActionHash, ActionHash)],
    unmoved: Unmoved,
}

#[derive(Deserialize, Debug)]
struct ImportReport {
    moved: Vec<(ActionHash, ActionHash)>,
    waiting: Vec<ActionHash>,
    dropped: u32,
}

/// What became of one chain.
#[derive(Debug, Default)]
pub(crate) struct Done {
    pub(crate) report: CellReport,
    pub(crate) moved: Vec<(ActionHash, ActionHash)>,
    /// Moved before this, by whoever.
    pub(crate) already: Vec<(ActionHash, ActionHash)>,
}

/// Where each of `old` moved, as `new` knows it.
pub(crate) async fn resolve(
    to: &impl Calls,
    new: &CellId,
    old: Vec<ActionHash>,
) -> anyhow::Result<Vec<(ActionHash, ActionHash)>> {
    let mut out = Vec::new();
    for chunk in old.chunks(RESOLVE_CHUNK) {
        let asked = chunk.to_vec();
        let moved: Vec<Option<ActionHash>> = to.call(new, "migrate", "resolve", asked).await?;
        out.extend(
            chunk
                .iter()
                .cloned()
                .zip(moved)
                .filter_map(|(o, n)| Some((o, n?))),
        );
    }
    Ok(out)
}

/// Write `export`'s records into `new`, skipping what already moved there. The records are
/// one person's chain, their own or someone else's being carried (ADR 0146).
pub(crate) async fn import_export(
    to: &impl Calls,
    new: &CellId,
    export: &Export,
    moving: &Moving,
) -> anyhow::Result<Done> {
    let mut done = Done::default();
    let mut groups = groups(&export.records);
    groups.retain(|g| {
        let entry = g.last().and_then(|r| r.action().entry_hash());
        !entry.is_some_and(|e| moving.leave.entries.contains(e))
    });
    done.report.dropped += export.records.len() - groups.iter().map(Vec::len).sum::<usize>();
    let hashes = groups.iter().filter_map(|g| g.last());
    let hashes = hashes.map(|r| r.action_address().clone()).collect();
    done.already = resolve(to, new, hashes).await?;
    done.report.already += done.already.len();
    let gone: BTreeMap<&ActionHash, &ActionHash> =
        done.already.iter().map(|(o, n)| (o, n)).collect();
    let left = groups
        .into_iter()
        .filter(|g| {
            g.last()
                .is_some_and(|r| !gone.contains_key(r.action_address()))
        })
        .collect::<Vec<_>>();
    let mut chunk: Vec<Vec<Record>> = Vec::new();
    for group in left {
        chunk.push(group);
        if chunk.iter().map(Vec::len).sum::<usize>() >= IMPORT_CHUNK {
            import_chunk(to, new, export, &chunk, moving, &mut done).await;
            chunk.clear();
        }
    }
    if !chunk.is_empty() {
        import_chunk(to, new, export, &chunk, moving, &mut done).await;
    }
    Ok(done)
}

/// Records in groups that are never split between imports: a record that came from an even older
/// network travels with the proof right before it on its chain, and with what names it in between
/// (ADR 0131, 0188). Leaves out what a new network has no use for: such a proof by itself, and
/// sealed notes, which their person's device writes anew (a read mark for every message).
fn groups(records: &[Record]) -> Vec<Vec<Record>> {
    let mut notes: BTreeSet<&ActionHash> = BTreeSet::new();
    let mut out: Vec<Vec<Record>> = Vec::new();
    let mut open: Vec<Record> = Vec::new();
    for record in records {
        let follows = open
            .last()
            .is_some_and(|r: &Record| r.action().action_seq() + 1 == record.action().action_seq());
        if !follows {
            open.clear();
        }
        if migrate_proof::moves_in(record).is_some() || migrate_proof::proof_in(record).is_some() {
            open.push(record.clone());
            continue;
        }
        let note = match &record.action().data {
            ActionData::CreateLink(l) => (l.zome_index.0, l.link_type.0) == NOTES,
            ActionData::DeleteLink(d) => notes.contains(&d.link_add_address),
            _ => false,
        };
        if note {
            notes.insert(record.action_address());
            open.clear();
            continue;
        }
        open.push(record.clone());
        out.push(std::mem::take(&mut open));
    }
    out
}

/// The health zome's `Notes` links (`migrate_origin::HealthLink`).
const NOTES: (u8, u8) = (0, 3);

/// Import `groups` in one call; if the new network refuses one of them the whole call is
/// undone, so try them one group at a time and count the refused.
async fn import_chunk(
    to: &impl Calls,
    new: &CellId,
    export: &Export,
    groups: &[Vec<Record>],
    moving: &Moving,
    done: &mut Done,
) {
    let known = &moving.known();
    let batch = |records| ImportBatch {
        zomes: &export.zomes,
        records,
        start: export.start.as_ref(),
        known,
        unmoved: moving.unmoved,
    };
    let records: Vec<Record> = groups.concat();
    let all: anyhow::Result<ImportReport> =
        to.call(new, "migrate", "import_own", batch(&records)).await;
    if let Ok(report) = all {
        add(done, report);
        return;
    }
    for one in groups.iter().map(Vec::as_slice) {
        let single: anyhow::Result<ImportReport> =
            to.call(new, "migrate", "import_own", batch(one)).await;
        match single {
            Ok(report) => add(done, report),
            // A vote on a report of it, say: nothing without what it is about.
            Err(e) if moving.leave.missed_by(&format!("{e:#}"), one.last()) => {
                done.report.dropped += one.len();
            }
            Err(e) => {
                done.report.refused += 1;
                done.report.why.get_or_insert_with(|| format!("{e:#}"));
            }
        }
    }
}

fn add(done: &mut Done, report: ImportReport) {
    done.report.moved += report.moved.len();
    done.report.waiting += report.waiting.len();
    done.report.dropped += usize::try_from(report.dropped).unwrap_or(usize::MAX);
    done.moved.extend(report.moved);
}

#[cfg(test)]
mod tests {
    use super::Unmoved;

    #[test]
    fn records_wait_for_others_until_the_old_network_is_about_to_go() {
        assert_eq!(Unmoved::now("project", 0, false), Unmoved::Wait);
        assert_eq!(Unmoved::now("project", 0, true), Unmoved::KeepText);
        assert_eq!(Unmoved::now("directory", 19, true), Unmoved::Wait);
        assert_eq!(Unmoved::now("directory", 20, false), Unmoved::Wait);
        assert_eq!(Unmoved::now("directory", 20, true), Unmoved::Keep);
    }
}
