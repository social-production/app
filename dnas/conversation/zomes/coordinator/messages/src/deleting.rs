//! Deleting a private chat for yourself (ADR 0197). A chat is its own network, so one device's copy
//! goes by deleting that cell. A device must never join it again: a second start would give its key
//! two histories. So a note only your devices can read comes first, and [`crate::inbox`] leaves out
//! every chat it names. The other person keeps theirs.

use std::collections::BTreeSet;

use acting::query;
use hdk::prelude::*;
use messages_integrity::UnitEntryTypes;

use crate::inbox::{inbox_only, is_invitable};
use crate::people::load;
use crate::{guest, own};

/// The kind of note that says a chat was deleted (`acting::keep`).
const DELETED: &str = "deleted";
/// Older messages than your newest this many are taken as sent: reading each costs a look-up.
const LOOK_BACK: usize = 200;

/// Delete these chats on all your devices: the note each of them acts on.
#[hdk_extern]
pub fn delete_chats(seeds: Vec<String>) -> ExternResult<()> {
    inbox_only()?;
    let gone = deleted_seeds()?;
    for seed in seeds {
        if !is_invitable(&seed) {
            return Err(guest("That isn't a chat or a private event."));
        }
        if !gone.contains(&seed) {
            acting::keep(DELETED, seed, Some(true))?;
        }
    }
    Ok(())
}

/// A chat you deleted, and when.
#[derive(Serialize, Deserialize, Debug)]
pub struct DeletedChat {
    pub seed: String,
    pub at: Timestamp,
}

/// The chats you deleted, on any device.
#[hdk_extern]
pub fn deleted_chats() -> ExternResult<Vec<DeletedChat>> {
    inbox_only()?;
    let kept: Vec<(Timestamp, String, bool)> = acting::kept(DELETED)?;
    Ok(kept
        .into_iter()
        .map(|(at, seed, _)| DeletedChat { seed, at })
        .collect())
}

pub fn deleted_seeds() -> ExternResult<BTreeSet<String>> {
    Ok(deleted_chats(())?.into_iter().map(|c| c.seed).collect())
}

#[derive(Serialize, Deserialize, Debug)]
pub struct DropInput {
    pub dna: DnaHash,
    /// The cell still runs, so it is stopped first.
    pub running: bool,
}

/// Remove one chat's cell from this device: its messages, photos and your history in it. Asked of
/// the inbox, since a cell can't remove itself.
#[hdk_extern]
pub fn drop_chat(input: DropInput) -> ExternResult<()> {
    inbox_only()?;
    let clone_cell_id = CloneCellId::DnaHash(input.dna);
    if input.running {
        disable_clone_cell(DisableCloneCellInput {
            clone_cell_id: clone_cell_id.clone(),
        })?;
    }
    delete_clone_cell(DeleteCloneCellInput { clone_cell_id })
}

/// What deleting this chat now would lose.
#[derive(Serialize, Deserialize, Debug)]
pub struct Unsent {
    /// Messages this device wrote that nobody else is known to hold yet.
    pub messages: u32,
    /// The same for having left a group.
    pub leaving: bool,
    /// Someone else has opened this chat at least once.
    pub joined: bool,
    /// A request to a service in it still waits for an answer.
    pub request: bool,
}

/// Whether someone other than the caller holds `action`: a receipt from one of their devices.
fn held(action: &ActionHash, mine: &[AgentPubKey]) -> ExternResult<bool> {
    let sets = get_validation_receipts(GetValidationReceiptsInput::new(action.clone()))?;
    Ok(sets
        .iter()
        .flat_map(|s| &s.receipts)
        .flat_map(|r| &r.validators)
        .any(|v| !mine.contains(v)))
}

#[hdk_extern]
pub fn unsent() -> ExternResult<Unsent> {
    let chat = load()?;
    let here = agent_info()?.agent_initial_pubkey;
    let mut mine = migrate_origin::devices_of(chat.me.clone())?;
    mine.push(here.clone());
    // Only what this device wrote: the others look after theirs.
    let written = |records: Vec<Record>| -> Vec<ActionHash> {
        let of_here = records.into_iter().filter(|r| r.action().author() == &here);
        of_here.map(|r| r.action_address().clone()).collect()
    };
    let read = crate::receipts::peer_read_at(())?;
    let gone = own::deleted()?;
    let said = own::messages()?
        .into_iter()
        .filter(|r| read.is_none_or(|at| r.action().timestamp() > at));
    let mut messages = 0;
    for hash in written(said.collect()).iter().rev().take(LOOK_BACK) {
        if !gone.contains(hash) && !held(hash, &mine)? {
            messages += 1;
        }
    }
    let leaves = EntryType::App(UnitEntryTypes::Leave.try_into()?);
    let left = query(ChainQueryFilter::new().entry_type(leaves))?;
    let leaving = match written(left).last() {
        Some(hash) => !held(hash, &mine)?,
        None => false,
    };
    let mut joined = false;
    for person in chat.roster.members.iter().filter(|m| *m != &chat.me) {
        joined = joined || !migrate_origin::devices_of(person.clone())?.is_empty();
    }
    let request = crate::service::service_requests(())?
        .iter()
        .any(|r| r.status == "open");
    Ok(Unsent {
        messages,
        leaving,
        joined,
        request,
    })
}
