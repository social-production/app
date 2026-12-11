//! `import_own`: write exported records again on this network, oldest first.
//!
//! Each record's hashes are swapped through `sp_migrate::HashMapping` (own records moved
//! earlier in this batch or given in `known`, then other people's through `proof::moved_to`).
//! A record that still points at a hash nobody has moved waits for a later start. Records
//! with nothing to carry over (genesis, capability grants, the migration's own links, deletes
//! of anything not moved) are dropped.
//!
//! Each record written is preceded by a `MigratedFrom` proof (its old signed action and entry),
//! so validators judge it at its original time (ADR 0131 amendment). A record that already
//! came from an earlier network carries that first proof on: its old chain holds it right
//! before the record, and the driver never splits the two between batches.

use hdk::prelude::*;
use migrate_proof::{MigratedFrom, MAGIC};
use sp_migrate::HashMapping;

use crate::proof;
use crate::{ImportBatch, ImportReport};

enum Step {
    Moved(ActionHash, Option<(EntryHash, EntryHash)>),
    Wait,
    Drop,
}

/// What a record is written as here, its hashes already swapped.
enum Write {
    Create(CreateInput),
    Update(ActionHash, Entry),
    Delete(ActionHash),
    Link(CreateLinkInput),
    Unlink(ActionHash),
}

pub fn run(batch: ImportBatch) -> ExternResult<ImportReport> {
    let here: Vec<String> = dna_info()?
        .zome_names
        .iter()
        .map(|z| z.0.to_string())
        .collect();
    let mut map = HashMapping::new();
    for (old, new) in &batch.known {
        map.insert(old, new);
    }
    let mut report = ImportReport::default();
    // An earlier network's proof, kept for the record right after it on the old chain.
    let mut carried: Option<(u32, MigratedFrom)> = None;
    for record in &batch.records {
        let seq = record.action().action_seq();
        if let Some(proof) = proof_in(record) {
            carried = Some((seq, proof));
            report.dropped += 1;
            continue;
        }
        let carry = carried
            .take()
            .and_then(|(at, proof)| (at + 1 == seq).then_some(proof));
        match step(record, &batch.zomes, &here, &mut map, carry)? {
            Step::Moved(new, entry) => {
                let old = record.action_address().clone();
                map.insert(old.get_raw_39(), new.get_raw_39());
                if let Some((old_e, new_e)) = entry {
                    map.insert(old_e.get_raw_39(), new_e.get_raw_39());
                    report.entries.push((old_e, new_e));
                }
                proof::link(&record.signed_action, &new)?;
                report.moved.push((old, new));
            }
            Step::Wait => report.waiting.push(record.action_address().clone()),
            Step::Drop => report.dropped += 1,
        }
    }
    Ok(report)
}

fn step(
    record: &Record,
    zomes: &[String],
    here: &[String],
    map: &mut HashMapping,
    carried: Option<MigratedFrom>,
) -> ExternResult<Step> {
    let Some(write) = plan(record, zomes, here, map)? else {
        return Ok(Step::Drop);
    };
    let Ok(write) = write else {
        return Ok(Step::Wait);
    };
    // Right before the record, so it is the record's previous action.
    let proof = carried.unwrap_or_else(|| MigratedFrom {
        magic: MAGIC.into(),
        action: record.action().clone(),
        signature: record.signature().clone(),
        entry: app_bytes(record),
    });
    create_entry(health_integrity::EntryTypes::MigratedFrom(proof))?;
    let (new, entry) = match write {
        Write::Create(input) => {
            let entry = input.entry.clone();
            (create(input)?, Some(entry))
        }
        Write::Update(original, entry) => (
            update(UpdateInput {
                original_action_address: original,
                entry: entry.clone(),
                chain_top_ordering: ChainTopOrdering::Strict,
            })?,
            Some(entry),
        ),
        Write::Delete(target) => (delete(target)?, None),
        Write::Link(input) => (HDK.with(|h| h.borrow().create_link(input))?, None),
        Write::Unlink(link) => (delete_link(link, GetOptions::default())?, None),
    };
    let entry = match (entry, record.action().data.entry_hash()) {
        (Some(e), Some(old)) => Some((old.clone(), hash_entry(e)?)),
        _ => None,
    };
    Ok(Step::Moved(new, entry))
}

/// `None`: nothing to carry over. `Some(Err(()))`: waits on a hash nobody has moved yet.
type Plan = Option<Result<Write, ()>>;

fn plan(
    record: &Record,
    zomes: &[String],
    here: &[String],
    map: &mut HashMapping,
) -> ExternResult<Plan> {
    let zome = |index: ZomeIndex| {
        let name = zomes.get(usize::from(index.0))?;
        here.iter()
            .position(|z| z == name)
            .and_then(|i| u8::try_from(i).ok())
    };
    Ok(match &record.action().data {
        ActionData::Create(c) => match (&c.entry_type, app_bytes(record)) {
            (EntryType::App(def), Some(bytes)) => match zome(def.zome_index) {
                Some(z) => Some(swapped(map, &bytes)?.map(|bytes| {
                    Write::Create(CreateInput::new(
                        EntryDefLocation::App(AppEntryDefLocation {
                            zome_index: ZomeIndex(z),
                            entry_def_index: def.entry_index,
                        }),
                        def.visibility,
                        app_entry(bytes),
                        ChainTopOrdering::Strict,
                    ))
                })),
                None => None,
            },
            _ => None,
        },
        ActionData::Update(u) => match (&u.entry_type, app_bytes(record)) {
            (EntryType::App(_), Some(bytes)) => Some(
                match (
                    follow(map, &u.original_action_address)?,
                    swapped(map, &bytes)?,
                ) {
                    (Some(original), Ok(b)) => Ok(Write::Update(original, app_entry(b))),
                    _ => Err(()),
                },
            ),
            _ => None,
        },
        ActionData::Delete(d) => follow(map, &d.deletes_address)?.map(|t| Ok(Write::Delete(t))),
        ActionData::DeleteLink(d) => {
            follow(map, &d.link_add_address)?.map(|t| Ok(Write::Unlink(t)))
        }
        ActionData::CreateLink(l) if l.tag.0.starts_with(proof::MIGRATED) => None,
        ActionData::CreateLink(l) => match zome(l.zome_index) {
            Some(z) => Some(link(map, l, z)?),
            None => None,
        },
        _ => None,
    })
}

fn link(map: &mut HashMapping, l: &CreateLinkData, zome: u8) -> ExternResult<Result<Write, ()>> {
    let (Ok(base), Ok(target), Ok(tag)) = (
        swapped(map, l.base_address.get_raw_39())?,
        swapped(map, l.target_address.get_raw_39())?,
        swapped(map, &l.tag.0)?,
    ) else {
        return Ok(Err(()));
    };
    Ok(Ok(Write::Link(CreateLinkInput::new(
        AnyLinkableHash::from_raw_39(base),
        AnyLinkableHash::from_raw_39(target),
        ZomeIndex(zome),
        l.link_type,
        LinkTag::new(tag),
        ChainTopOrdering::Strict,
    ))))
}

/// `bytes` with every hash swapped, or `Err` if one hasn't moved yet. Action hashes still
/// unknown are looked up among other people's migrations, and kept for the rest of the batch.
fn swapped(map: &mut HashMapping, bytes: &[u8]) -> ExternResult<Result<Vec<u8>, ()>> {
    for old in map.swap(bytes).waiting {
        if sp_migrate::Kind::of(&old) == Some(sp_migrate::Kind::Action) {
            follow(map, &ActionHash::from_raw_39(old))?;
        }
    }
    let out = map.swap(bytes);
    Ok(if out.waiting.is_empty() {
        Ok(out.bytes)
    } else {
        Err(())
    })
}

/// The new hash of an action this record points at: moved in this batch, or by its author.
fn follow(map: &mut HashMapping, old: &ActionHash) -> ExternResult<Option<ActionHash>> {
    if let Some(new) = map.get(old.get_raw_39()) {
        return Ok(Some(ActionHash::from_raw_39(new.to_vec())));
    }
    let found = match proof::moved_to(old)? {
        Some(new) => Some(new),
        None => moved_elsewhere(old),
    };
    if let Some(new) = &found {
        map.insert(old.get_raw_39(), new.get_raw_39());
    }
    Ok(found)
}

/// Networks whose records others point at across networks: a directory listing names its
/// project's space, which moved in the commons (the app's `project` role).
const OTHER_ROLES: [&str; 2] = ["project", "directory"];

/// `old`'s new hash as another network of this app knows it (`None` if none does, or the
/// app has no such role, as in a carrier's own single-network app).
fn moved_elsewhere(old: &ActionHash) -> Option<ActionHash> {
    OTHER_ROLES.into_iter().find_map(|role| {
        let response = call(
            CallTargetCell::OtherRole(role.into()),
            ZomeName::from("migrate"),
            "resolve".into(),
            None,
            vec![old.clone()],
        )
        .ok()?;
        match response {
            ZomeCallResponse::Ok(io) => io
                .decode::<Vec<Option<ActionHash>>>()
                .ok()?
                .into_iter()
                .next()
                .flatten(),
            _ => None,
        }
    })
}

/// The `MigratedFrom` a record holds, if it is one (from an earlier migration).
fn proof_in(record: &Record) -> Option<MigratedFrom> {
    let bytes = app_bytes(record)?;
    let proof: MigratedFrom = decode(&bytes).ok()?;
    (proof.magic == MAGIC).then_some(proof)
}

fn app_bytes(record: &Record) -> Option<Vec<u8>> {
    match record.entry().as_option()? {
        Entry::App(bytes) => Some(bytes.bytes().clone()),
        _ => None,
    }
}

fn app_entry(bytes: Vec<u8>) -> Entry {
    Entry::App(AppEntryBytes(SerializedBytes::from(UnsafeBytes::from(
        bytes,
    ))))
}
