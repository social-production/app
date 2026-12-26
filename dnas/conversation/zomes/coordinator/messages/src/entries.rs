//! Reading one kind of chat entry: the caller's own chain (seen before gossip) plus what the
//! network lists under an anchor, each once, oldest first.

use std::cell::RefCell;
use std::collections::BTreeSet;

use acting::query;
use hdk::prelude::*;
use messages_integrity::{is_type, LinkTypes, UnitEntryTypes};

use crate::reads;

/// One entry with who wrote it and when.
#[derive(Clone, Debug)]
pub struct Found<T> {
    pub hash: ActionHash,
    pub author: AgentPubKey,
    pub at: Timestamp,
    pub entry: T,
}

pub fn path(name: &str) -> ExternResult<EntryHash> {
    Path::from(name).path_entry_hash()
}

/// The kinds [`all`] reads. Messages and file parts, of which there can be thousands, are not
/// among them.
const LISTED: [UnitEntryTypes; 12] = [
    UnitEntryTypes::Invite,
    UnitEntryTypes::Title,
    UnitEntryTypes::Removal,
    UnitEntryTypes::Leave,
    UnitEntryTypes::Edit,
    UnitEntryTypes::Pin,
    UnitEntryTypes::Call,
    UnitEntryTypes::Report,
    UnitEntryTypes::ReportVote,
    UnitEntryTypes::ServiceRequest,
    UnitEntryTypes::RequestStatus,
    UnitEntryTypes::Manager,
];

type Listed = Vec<(EntryType, ActionHash)>;

thread_local! {
    /// The caller's own entries of the `LISTED` kinds, and the chain head they were read at.
    static OWN: RefCell<Option<(ActionHash, Listed)>> = const { RefCell::new(None) };
}

fn own_of(filter: ChainQueryFilter) -> ExternResult<Listed> {
    Ok(query(filter.action_type(ActionType::Create))?
        .iter()
        .filter_map(|r| {
            let kind = r.action().entry_type()?.clone();
            Some((kind, r.action_address().clone()))
        })
        .collect())
}

/// The caller's own `unit` entries. Holochain reads the whole chain for every query, whatever the
/// filter, and drawing a chat asks for seven kinds: they are read once and kept until the caller
/// writes.
fn own_hashes(unit: UnitEntryTypes) -> ExternResult<Vec<ActionHash>> {
    let kind = EntryType::App(unit.try_into()?);
    if !LISTED.contains(&unit) {
        let own = own_of(ChainQueryFilter::new().entry_type(kind))?;
        return Ok(own.into_iter().map(|(_, hash)| hash).collect());
    }
    let head = agent_info()?.chain_head.0;
    let read = OWN.with(|o| o.borrow().as_ref().is_some_and(|(at, _)| at == &head));
    if !read {
        let mut filter = ChainQueryFilter::new();
        for unit in LISTED {
            filter = filter.entry_type(EntryType::App(unit.try_into()?));
        }
        let own = own_of(filter)?;
        OWN.with(|o| *o.borrow_mut() = Some((head, own)));
    }
    Ok(OWN.with(|o| {
        let own = o.borrow();
        own.iter()
            .flat_map(|(_, listed)| listed)
            .filter(|(k, _)| k == &kind)
            .map(|(_, hash)| hash.clone())
            .collect()
    }))
}

/// Every `unit` entry listed by `link` on the `anchor` path, plus the caller's own.
pub fn all<T>(unit: UnitEntryTypes, link: LinkTypes, anchor: &str) -> ExternResult<Vec<Found<T>>>
where
    T: TryFrom<SerializedBytes, Error = SerializedBytesError>,
{
    let mut hashes = own_hashes(unit)?;
    let links = migrate_origin::get_links(
        LinkQuery::try_new(path(anchor)?, link)?,
        GetStrategy::default(),
    )?;
    hashes.extend(
        links
            .into_iter()
            .filter_map(|l| l.target.into_action_hash()),
    );
    let unique: Vec<ActionHash> = hashes
        .into_iter()
        .collect::<BTreeSet<_>>()
        .into_iter()
        .collect();
    decoded(reads::records(&unique)?.into_iter().flatten(), unit)
}

fn decoded<T>(
    records: impl Iterator<Item = Record>,
    unit: UnitEntryTypes,
) -> ExternResult<Vec<Found<T>>>
where
    T: TryFrom<SerializedBytes, Error = SerializedBytesError>,
{
    let mut out = Vec::new();
    for record in records {
        if !is_type(record.action(), unit)? {
            continue;
        }
        if let Some(entry) = record
            .entry()
            .to_app_option::<T>()
            .map_err(|e| wasm_error!(e))?
        {
            out.push(Found {
                hash: record.action_address().clone(),
                author: migrate_origin::author(&record),
                at: migrate_origin::time(&record),
                entry,
            });
        }
    }
    out.sort_by(|a, b| (a.at, &a.hash).cmp(&(b.at, &b.hash)));
    Ok(out)
}
