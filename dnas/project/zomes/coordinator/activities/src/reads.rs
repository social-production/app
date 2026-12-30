//! Reading activity records off the DHT, plus the caller's own fresh writes (network reads lag
//! right after a write).

use std::collections::BTreeSet;

use acting::query;
use hdk::prelude::*;
use project_integrity::{LinkTypes, UnitEntryTypes};

/// The current space's base: activities hang off it (ADR 0065).
pub fn anchor() -> ExternResult<AnyLinkableHash> {
    space_scope::base()
}

/// Those of `memberships` that (`Members` links) that belong to the current space, asked for
/// all at once: a person's own records span every space they are in.
pub fn all_in_space(memberships: Vec<ActionHash>) -> ExternResult<BTreeSet<ActionHash>> {
    let base = space_scope::base()?;
    let asked: BTreeSet<ActionHash> = memberships.into_iter().collect();
    let records = migrate_origin::records(asked.iter().cloned().collect())?;
    let here = |r: Option<Record>| {
        r.is_some_and(
            |r| matches!(&r.action().data, ActionData::CreateLink(l) if l.base_address == base),
        )
    };
    Ok(asked
        .into_iter()
        .zip(records)
        .filter_map(|(hash, record)| here(record).then_some(hash))
        .collect())
}

#[derive(Debug)]
pub struct Found<T> {
    pub hash: ActionHash,
    pub author: AgentPubKey,
    pub at: Timestamp,
    pub entry: T,
}

pub fn found<T: TryFrom<SerializedBytes, Error = SerializedBytesError>>(
    hash: ActionHash,
) -> ExternResult<Option<Found<T>>> {
    let record = get(hash.clone(), GetOptions::default())?;
    read_as(hash, record, None)
}

/// `record`, found at `hash`, as a `T`; `None` when it is missing or (with `kind`) of another type,
/// since suggestions and declines share one link type.
fn read_as<T: TryFrom<SerializedBytes, Error = SerializedBytesError>>(
    hash: ActionHash,
    record: Option<Record>,
    kind: Option<&EntryType>,
) -> ExternResult<Option<Found<T>>> {
    let Some(record) = record else {
        return Ok(None);
    };
    if kind.is_some_and(|k| record.action().entry_type() != Some(k)) {
        return Ok(None);
    }
    let entry = record
        .entry()
        .to_app_option::<T>()
        .map_err(|e| wasm_error!(e))?;
    Ok(entry.map(|entry| Found {
        hash,
        author: migrate_origin::author(&record),
        at: migrate_origin::time(&record),
        entry,
    }))
}

/// Records linked from `base`, plus the caller's own records of that type, oldest first.
pub fn linked<T: TryFrom<SerializedBytes, Error = SerializedBytesError>>(
    base: impl Into<AnyLinkableHash>,
    link_type: LinkTypes,
    entry_type: UnitEntryTypes,
) -> ExternResult<Vec<Found<T>>> {
    let links =
        migrate_origin::get_links(LinkQuery::try_new(base, link_type)?, GetStrategy::default())?;
    let mut hashes: Vec<ActionHash> = links
        .into_iter()
        .filter_map(|l| l.target.into_action_hash())
        .collect();
    let kind = EntryType::App(entry_type.try_into()?);
    let mine = query(
        ChainQueryFilter::new()
            .entry_type(kind.clone())
            .include_entries(true),
    )?;
    hashes.extend(mine.iter().map(|r| r.action_address().clone()));
    hashes.sort();
    hashes.dedup();
    let records = migrate_origin::records(hashes.clone())?;
    let mut out: Vec<Found<T>> = hashes
        .into_iter()
        .zip(records)
        .filter_map(|(h, r)| read_as::<T>(h, r, Some(&kind)).transpose())
        .collect::<ExternResult<_>>()?;
    out.sort_by(|a, b| (a.at, &a.hash).cmp(&(b.at, &b.hash)));
    Ok(out)
}

/// One live role taken on `activity`: who, which role, when, and the link's hash.
#[derive(Debug, Clone)]
pub struct Take {
    pub agent: AgentPubKey,
    pub role: u8,
    pub at: Timestamp,
    pub link: ActionHash,
}

pub fn takes(activity: &ActionHash) -> ExternResult<Vec<Take>> {
    let query = LinkQuery::try_new(activity.clone(), LinkTypes::Assignments)?;
    let links = migrate_origin::get_links(query, GetStrategy::default())?;
    Ok(links
        .into_iter()
        .filter_map(|l| {
            let role = *l.tag.0.first()?;
            Some(Take {
                agent: l.author,
                role,
                at: l.timestamp,
                link: l.create_link_hash,
            })
        })
        .collect())
}
