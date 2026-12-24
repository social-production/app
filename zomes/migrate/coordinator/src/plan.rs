//! What an old record is written as here, its hashes swapped (`import.rs`).

use std::collections::BTreeSet;

use hdk::prelude::*;
use health_integrity::{LinkTypes, UnitEntryTypes};
use sp_migrate::HashMapping;

use crate::{proof, Unmoved};

/// What a record is written as here, its hashes already swapped.
pub enum Write {
    Create(CreateInput),
    Update(ActionHash, Entry),
    Delete(ActionHash),
    Link(CreateLinkInput),
    Unlink(ActionHash),
}

/// `None`: nothing to carry over. `Some(Err(Waits))`: on a hash nobody has moved yet.
pub type Plan = Option<Result<Write, Waits>>;

pub struct Waits;

/// Old hashes and their new ones, looked up as they are met.
pub struct Swapping {
    map: HashMapping,
    /// Looked up in this batch and not moved by anyone.
    missing: BTreeSet<ActionHash>,
    unmoved: Unmoved,
}

impl Swapping {
    pub fn new(known: &[(ActionHash, ActionHash)], unmoved: Unmoved) -> Self {
        let mut out = Self {
            map: HashMapping::new(),
            missing: BTreeSet::new(),
            unmoved,
        };
        for (old, new) in known {
            out.insert(old, new);
        }
        out
    }

    pub fn insert(&mut self, old: &ActionHash, new: &ActionHash) {
        self.map.insert(old.get_raw_39(), new.get_raw_39());
    }

    /// `bytes` with every hash swapped, or `Waits` if one hasn't moved yet.
    pub fn swapped(&mut self, bytes: &[u8]) -> ExternResult<Result<Vec<u8>, Waits>> {
        self.swapped_or(bytes, self.unmoved)
    }

    fn swapped_or(
        &mut self,
        bytes: &[u8],
        unmoved: Unmoved,
    ) -> ExternResult<Result<Vec<u8>, Waits>> {
        let first = self.map.swap(bytes);
        let unknown: Vec<ActionHash> = first
            .waiting
            .iter()
            .chain(&first.waiting_text)
            .map(|raw| ActionHash::from_raw_39(raw.clone()))
            .collect();
        if unknown.is_empty() {
            return Ok(Ok(first.bytes));
        }
        self.look_up(unknown)?;
        let out = self.map.swap(bytes);
        let waits = match unmoved {
            Unmoved::Wait => !out.waiting.is_empty() || !out.waiting_text.is_empty(),
            Unmoved::KeepText => !out.waiting.is_empty(),
            Unmoved::Keep => false,
        };
        Ok(if waits { Err(Waits) } else { Ok(out.bytes) })
    }

    /// The new hash of an action this record can't do without: moved in this batch, or by others.
    fn follow(&mut self, old: &ActionHash) -> ExternResult<Option<ActionHash>> {
        if self.map.get(old.get_raw_39()).is_none() {
            self.look_up(vec![old.clone()])?;
        }
        let new = self.map.get(old.get_raw_39());
        Ok(new.map(|raw| ActionHash::from_raw_39(raw.to_vec())))
    }

    /// Look among other people's migrations, here and in the app's other networks.
    fn look_up(&mut self, mut hashes: Vec<ActionHash>) -> ExternResult<()> {
        hashes.retain(|h| !self.missing.contains(h));
        let here = proof::moved_to(&hashes)?;
        let mut left = self.take(hashes, here);
        for role in OTHER_ROLES {
            if left.is_empty() {
                return Ok(());
            }
            if let Some(there) = moved_elsewhere(role, &left) {
                left = self.take(left, there);
            }
        }
        self.missing.extend(left);
        Ok(())
    }

    fn take(&mut self, old: Vec<ActionHash>, new: Vec<Option<ActionHash>>) -> Vec<ActionHash> {
        let mut left = Vec::new();
        for (old, new) in old.into_iter().zip(new) {
            match new {
                Some(new) => self.insert(&old, &new),
                None => left.push(old),
            }
        }
        left
    }
}

/// Networks whose records others point at across networks: a directory listing names its
/// project's space, which moved in the commons (the app's `project` role).
const OTHER_ROLES: [&str; 2] = ["project", "directory"];

/// New hashes as another network of this app knows them (`None` if the app has no such role, as in
/// a carrier's own single-network app).
fn moved_elsewhere(role: &str, old: &[ActionHash]) -> Option<Vec<Option<ActionHash>>> {
    let response = call(
        CallTargetCell::OtherRole(role.into()),
        ZomeName::from("migrate"),
        "resolve".into(),
        None,
        old.to_vec(),
    );
    match response.ok()? {
        ZomeCallResponse::Ok(io) => io.decode().ok(),
        _ => None,
    }
}

/// This network's index for each zome of the old one, by name.
pub struct Zomes<'z> {
    pub old: &'z [String],
    pub here: Vec<String>,
}

impl Zomes<'_> {
    fn index(&self, old: ZomeIndex) -> Option<ZomeIndex> {
        let name = self.old.get(usize::from(old.0))?;
        let at = self.here.iter().position(|z| z == name)?;
        u8::try_from(at).ok().map(ZomeIndex)
    }

    fn health(&self, old: ZomeIndex) -> bool {
        self.old
            .get(usize::from(old.0))
            .is_some_and(|z| z == "health_integrity" || z == "health")
    }
}

pub fn plan(record: &Record, zomes: &Zomes<'_>, swapping: &mut Swapping) -> ExternResult<Plan> {
    Ok(match &record.action().data {
        ActionData::Create(c) => {
            let (EntryType::App(def), Some(bytes)) = (&c.entry_type, app_bytes(record)) else {
                return Ok(None);
            };
            if zomes.health(def.zome_index) && only_for_there(def.entry_index) {
                return Ok(None);
            }
            let Some(zome_index) = zomes.index(def.zome_index) else {
                return Ok(None);
            };
            Some(swapping.swapped(&bytes)?.map(|bytes| {
                Write::Create(CreateInput::new(
                    EntryDefLocation::App(AppEntryDefLocation {
                        zome_index,
                        entry_def_index: def.entry_index,
                    }),
                    def.visibility,
                    app_entry(bytes),
                    ChainTopOrdering::Strict,
                ))
            }))
        }
        ActionData::Update(u) => {
            let (EntryType::App(_), Some(bytes)) = (&u.entry_type, app_bytes(record)) else {
                return Ok(None);
            };
            let original = swapping.follow(&u.original_action_address)?;
            Some(match (original, swapping.swapped(&bytes)?) {
                (Some(original), Ok(b)) => Ok(Write::Update(original, app_entry(b))),
                _ => Err(Waits),
            })
        }
        ActionData::Delete(d) => {
            let gone = swapping.follow(&d.deletes_address)?;
            gone.map(|t| Ok(Write::Delete(t)))
        }
        ActionData::DeleteLink(d) => {
            let gone = swapping.follow(&d.link_add_address)?;
            gone.map(|t| Ok(Write::Unlink(t)))
        }
        ActionData::CreateLink(l) if zomes.health(l.zome_index) && not_moved(l) => None,
        ActionData::CreateLink(l) => match zomes.index(l.zome_index) {
            Some(zome) => Some(link(l, zome, swapping)?),
            None => None,
        },
        _ => None,
    })
}

/// Entries of the health zome that speak of the old network's own records.
fn only_for_there(entry: EntryDefIndex) -> bool {
    [UnitEntryTypes::Acting, UnitEntryTypes::Carried]
        .into_iter()
        .any(|t| entry.0 == t as u8)
}

/// Links of the health zome that are made anew here: the migration's own, a device listing itself
/// (as it joins), its person's list of what others carried and their notes (`notes.rs`), and what
/// nodes announce about themselves by the hour.
fn not_moved(link: &CreateLinkData) -> bool {
    let is = |t: LinkTypes| link.link_type.0 == t as u8;
    is(LinkTypes::Devices)
        || is(LinkTypes::Carried)
        || is(LinkTypes::Notes)
        || (is(LinkTypes::AllHeartbeats)
            && (link.tag.0.starts_with(proof::MIGRATED)
                || link.target_address.clone().into_agent_pub_key().is_some()))
}

fn link(
    l: &CreateLinkData,
    zome: ZomeIndex,
    swapping: &mut Swapping,
) -> ExternResult<Result<Write, Waits>> {
    // A link between things that aren't here is none, however late it is.
    let mut end = |hash: &AnyLinkableHash| swapping.swapped_or(hash.get_raw_39(), Unmoved::Wait);
    let (Ok(base), Ok(target)) = (end(&l.base_address)?, end(&l.target_address)?) else {
        return Ok(Err(Waits));
    };
    let Ok(tag) = swapping.swapped(&l.tag.0)? else {
        return Ok(Err(Waits));
    };
    Ok(Ok(Write::Link(CreateLinkInput::new(
        AnyLinkableHash::from_raw_39(base),
        AnyLinkableHash::from_raw_39(target),
        zome,
        l.link_type,
        LinkTag::new(tag),
        ChainTopOrdering::Strict,
    ))))
}

pub fn app_bytes(record: &Record) -> Option<Vec<u8>> {
    match record.entry().as_option()? {
        Entry::App(bytes) => Some(bytes.bytes().clone()),
        _ => None,
    }
}

pub fn app_entry(bytes: Vec<u8>) -> Entry {
    Entry::App(AppEntryBytes(SerializedBytes::from(UnsafeBytes::from(
        bytes,
    ))))
}
