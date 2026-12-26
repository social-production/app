//! Migrate coordinator zome, in all three DNAs (ADR 0131). A coordinator only: adding it
//! changes no DNA hash (`scripts/check-dna-hashes.sh`).
//!
//! On the old network, `export_own` pages through this agent's own chain. On the new one,
//! `import_own` writes those records again (each person can only sign their own), swapping
//! old hashes for new ones, and links every old hash to its new one with proof (`proof.rs`),
//! so other people's records that point at it can follow. `resolve` reads those links.
//!
//! Records of people who never update are carried across by anyone who holds them (ADR 0146):
//! `chain_of` reads their chain here and `import_own` writes it there as carried copies.

use hdk::prelude::*;
use migrate_proof::Start;

mod held;
mod import;
mod notes;
mod plan;
mod proof;

pub use held::ChainPage;

/// One page of `export_own`: chain positions `from` to `from + limit - 1`.
#[derive(Serialize, Deserialize, Debug)]
pub struct ExportPage {
    pub from: u32,
    pub limit: u32,
}

/// A page of this agent's own records, with the DNA's integrity zome names (in index order)
/// so the new network can find the same zome under a different index.
#[derive(Serialize, Deserialize, Debug)]
pub struct Export {
    pub dna: DnaHash,
    pub zomes: Vec<String>,
    pub records: Vec<Record>,
    /// The beginning of that chain, with the pass of the device whose it is (ADR 0188).
    pub start: Option<Start>,
    /// The next page's `from`, or `None` at the chain's head.
    pub next: Option<u32>,
}

/// What to do with a record that points at something nobody has moved.
#[derive(Serialize, Deserialize, Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Unmoved {
    /// Leave it for a later start.
    #[default]
    Wait,
    /// Move it when only its text names such a thing: a link in a message to a page that is gone.
    KeepText,
    /// Move it as it is: the old network is about to go, and all of the rest of it is worth keeping.
    Keep,
}

/// Records of one chain on the old network, oldest first, and hashes known to have moved in
/// networks this one can't ask (private chats).
#[derive(Serialize, Deserialize, Debug)]
pub struct ImportBatch {
    pub zomes: Vec<String>,
    pub records: Vec<Record>,
    pub start: Option<Start>,
    pub known: Vec<(ActionHash, ActionHash)>,
    #[serde(default)]
    pub unmoved: Unmoved,
}

/// What `import_own` did: old → new for each record written, the old actions still waiting on someone else's migration, and how many records had nothing to
/// carry over (genesis, capability grants, deletes of those).
#[derive(Serialize, Deserialize, Debug, Default)]
pub struct ImportReport {
    pub moved: Vec<(ActionHash, ActionHash)>,
    pub waiting: Vec<ActionHash>,
    pub dropped: u32,
}

#[hdk_extern]
pub fn export_own(page: ExportPage) -> ExternResult<Export> {
    let limit = page.limit.clamp(1, 200);
    let to = page.from.saturating_add(limit - 1);
    let filter = ChainQueryFilter::new()
        .sequence_range(ChainQueryFilterRange::ActionSeqRange(page.from, to))
        .include_entries(true);
    let mut records = query(filter)?;
    let start = query(ChainQueryFilter::new().action_type(ActionType::AgentValidationPkg))?.pop();
    // A device its person removed takes along only what it wrote before.
    let this = agent_info()?.agent_initial_pubkey;
    held::leave_out_removed(&mut records, &this, start.as_ref())?;
    let head = query(ChainQueryFilter::new().descending())?
        .first()
        .map_or(0, |r| r.action().action_seq());
    let info = dna_info()?;
    Ok(Export {
        dna: info.hash,
        zomes: info.zome_names.iter().map(|z| z.0.to_string()).collect(),
        records,
        start: start.map(held::signed),
        next: (to < head).then(|| to + 1),
    })
}

#[hdk_extern]
pub fn import_own(batch: ImportBatch) -> ExternResult<ImportReport> {
    import::run(batch)
}

/// Someone's records on this (old) network, to carry across for them (ADR 0146).
#[hdk_extern]
pub fn chain_of(page: ChainPage) -> ExternResult<Export> {
    held::chain_of(page)
}

/// Who wrote around `bases` (links from them, and the records they are), to walk outwards.
#[hdk_extern]
pub fn link_authors(bases: Vec<AnyLinkableHash>) -> ExternResult<Vec<AgentPubKey>> {
    held::link_authors(bases)
}

/// Where each old action hash moved, if its author has migrated it (`None` otherwise).
#[hdk_extern]
pub fn resolve(old: Vec<ActionHash>) -> ExternResult<Vec<Option<ActionHash>>> {
    proof::moved_to(&old)
}

/// Keep the caller's notes from the old network here, with the hashes in them swapped
/// (`health::own_notes`). Returns how many point at something nobody has moved.
#[hdk_extern]
pub fn import_notes(batch: notes::NoteBatch) -> ExternResult<usize> {
    notes::run(batch)
}
