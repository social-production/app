//! Whether a moved record is what its proof says, asked by every integrity zome before its own
//! rules (ADR 0188). One that isn't is refused, so whoever reads a moved record needs only the
//! proof before it and compares nothing.

use hdi::prelude::*;
use sp_migrate::Swap;

use crate::{moved_copy, proof_in, Kind, MigratedFrom};

/// A zome's entry and link types that point at records of other networks (a project's asset names a
/// holding body in the directory), which nobody can look up here: those may point at anything.
#[derive(Clone, Copy, Debug)]
pub struct Elsewhere {
    pub entries: &'static [u8],
    pub links: &'static [u8],
}

impl Elsewhere {
    pub const NOTHING: Self = Self {
        entries: &[],
        links: &[],
    };

    fn holds(&self, action: &Action) -> bool {
        match &action.data {
            ActionData::CreateLink(link) => self.links.contains(&link.link_type.0),
            _ => matches!(action.entry_type(), Some(EntryType::App(def))
                if self.entries.contains(&def.entry_index.0)),
        }
    }
}

/// Why the record in `op` is refused as a moved one; `None` for one that fits its proof and for
/// everything written here.
pub fn refused(op: &Op, elsewhere: Elsewhere) -> ExternResult<Option<&'static str>> {
    let (action, entry) = match op {
        Op::CreateRecord(o) => (o.record.action(), o.record.entry().as_option()),
        Op::CreateEntry(o) => (&o.action.hashed.content, Some(&o.entry)),
        Op::Update(o) => (&o.update.hashed.content, o.new_entry.as_ref()),
        Op::Delete(o) => (&o.delete.hashed.content, None),
        Op::CreateLink(o) => (&o.create_link.hashed.content, None),
        Op::DeleteLink(o) => (&o.delete_link.hashed.content, None),
        Op::AgentActivity(_) => return Ok(None),
    };
    let (Some(kind), Some(prev)) = (Kind::of(action), action.prev_action()) else {
        return Ok(None);
    };
    let Some(proof) = proof_in(&must_get_valid_record(prev.clone())?) else {
        return Ok(None);
    };
    if Kind::of(&proof.action) != Some(kind) || proof.action.timestamp() > action.timestamp() {
        return Ok(Some("a moved record is of its proof's kind"));
    }
    let bytes = match entry {
        Some(Entry::App(bytes)) => Some(bytes.bytes().as_slice()),
        _ => None,
    };
    let Some(swaps) = differences(&proof, action, bytes) else {
        return Ok(Some("a moved record says what its original said"));
    };
    let open = elsewhere.holds(action);
    for swap in swaps {
        // Text may name a project in another network, as a listing does.
        if swap.text || (open && Some(&swap.old) != proof.cited().map(raw).as_ref()) {
            continue;
        }
        if !same_thing(&swap, &proof, action)? {
            return Ok(Some("a moved record points at what its original did"));
        }
    }
    Ok(None)
}

fn raw(hash: ActionHash) -> Vec<u8> {
    hash.get_raw_39().to_vec()
}

/// Every hash that is another one in the new record; `None` when anything else differs.
fn differences(proof: &MigratedFrom, action: &Action, entry: Option<&[u8]>) -> Option<Vec<Swap>> {
    let mut out = match (&proof.entry, entry) {
        (Some(was), Some(is)) => sp_migrate::swaps(was, is)?,
        (None, None) => Vec::new(),
        _ => return None,
    };
    let mut also = |was: &[u8], is: &[u8]| {
        out.extend(sp_migrate::swaps(was, is)?);
        Some(())
    };
    match (&proof.action.data, &action.data) {
        (ActionData::CreateLink(was), ActionData::CreateLink(is)) => {
            also(&was.tag.0, &is.tag.0)?;
            also(was.base_address.get_raw_39(), is.base_address.get_raw_39())?;
            also(
                was.target_address.get_raw_39(),
                is.target_address.get_raw_39(),
            )?;
        }
        (ActionData::Update(was), ActionData::Update(is)) => also(
            was.original_action_address.get_raw_39(),
            is.original_action_address.get_raw_39(),
        )?,
        (ActionData::Delete(was), ActionData::Delete(is)) => also(
            was.deletes_address.get_raw_39(),
            is.deletes_address.get_raw_39(),
        )?,
        (ActionData::DeleteLink(was), ActionData::DeleteLink(is)) => also(
            was.link_add_address.get_raw_39(),
            is.link_add_address.get_raw_39(),
        )?,
        _ => {}
    }
    Some(out)
}

/// The new hash is the old thing: its moved copy, or, for the pass a record cites, the start of the
/// same device's chain here.
fn same_thing(swap: &Swap, proof: &MigratedFrom, action: &Action) -> ExternResult<bool> {
    let hash = |raw: &[u8]| ActionHash::from_raw_39(raw.to_vec());
    let (old, new) = (hash(&swap.old), hash(&swap.new));
    if proof.cited().as_ref() == Some(&old) {
        let device = proof.action.author();
        let start = must_get_action(new)?;
        return Ok(action.author() == device
            && pass_proof::person_in(start.action(), device).as_ref() == Some(&proof.person()));
    }
    moved_copy(&new, &old, &|hash| {
        Ok(Some(must_get_valid_record(hash.clone())?))
    })
}
