//! Health integrity zome, included in every DNA. A `Heartbeat` is an immutable note
//! linked from a global anchor; the platform check (M0) and network monitoring use it
//! to prove authoring, validation and gossip work between two nodes. It also holds each
//! migrated record's proof of its original (`MigratedFrom`, ADR 0131), since every DNA has it.

use hdi::prelude::*;
pub use migrate_proof::MigratedFrom;
pub use pass_proof::Acting;
use sp_core::limits::{text_ok, NOTE_MAX};

#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Heartbeat {
    pub note: String,
}

// A proof is a whole old record; entries are built once per validation, so the size is fine.
#[allow(clippy::large_enum_variant)]
#[derive(Serialize, Deserialize)]
#[serde(tag = "type")]
#[hdk_entry_types]
#[unit_enum(UnitEntryTypes)]
pub enum EntryTypes {
    Heartbeat(Heartbeat),
    MigratedFrom(MigratedFrom),
    Acting(Acting),
}

#[derive(Serialize, Deserialize)]
#[hdk_link_types]
pub enum LinkTypes {
    AllHeartbeats,
    /// A person -> one of their devices, written by that device as it joins (ADR 0175).
    Devices,
}

#[hdk_extern]
pub fn genesis_self_check(data: GenesisSelfCheckData) -> ExternResult<ValidateCallbackResult> {
    pass_proof::check_joining(&data.agent_key, data.membrane_proof.as_ref())
}

#[hdk_extern]
pub fn validate(op: Op) -> ExternResult<ValidateCallbackResult> {
    match op.flattened::<EntryTypes, LinkTypes>()? {
        FlatOp::CreateEntry(OpEntry::CreateEntry { app_entry, .. })
        | FlatOp::CreateRecord(OpRecord::CreateEntry { app_entry, .. }) => {
            validate_create(&app_entry)
        }
        FlatOp::CreateEntry(OpEntry::UpdateEntry { .. })
        | FlatOp::Update(OpUpdate::Entry { .. })
        | FlatOp::CreateRecord(OpRecord::UpdateEntry { .. } | OpRecord::DeleteEntry { .. })
        | FlatOp::Delete(_) => invalid("heartbeats and migration proofs are immutable"),
        FlatOp::Link(OpLink::CreateLink {
            link_type: LinkTypes::Devices,
            action,
        })
        | FlatOp::CreateRecord(OpRecord::CreateLink {
            link_type: LinkTypes::Devices,
            action,
        }) => validate_device(&action),
        FlatOp::Link(OpLink::DeleteLink { .. })
        | FlatOp::CreateRecord(OpRecord::DeleteLink { .. }) => {
            invalid("heartbeat links are permanent")
        }
        FlatOp::AgentActivity(OpActivity::AgentValidationPkg {
            membrane_proof,
            action,
        }) => pass_proof::check_joining(action.author(), membrane_proof.as_ref()),
        _ => Ok(ValidateCallbackResult::Valid),
    }
}

/// A device lists itself, under the person its pass names. A carried copy lists nobody: the
/// device it names isn't its writer.
fn validate_device(action: &TypedAction<CreateLinkData>) -> ExternResult<ValidateCallbackResult> {
    let device = action.target_address.clone().into_agent_pub_key();
    let person = action.base_address.clone().into_agent_pub_key();
    let origin = migrate_proof::link_origin(action)?;
    if device.as_ref() == Some(action.author())
        && person.as_ref() == Some(&origin.author)
        && !origin.carried
    {
        Ok(ValidateCallbackResult::Valid)
    } else {
        invalid("a device lists itself, under its own person")
    }
}

fn validate_create(entry: &EntryTypes) -> ExternResult<ValidateCallbackResult> {
    match entry {
        // Your own old record, or someone else's you carry across (ADR 0146): either way it
        // must be signed by its author and whole.
        EntryTypes::MigratedFrom(proof) if migrate_proof::sound(proof)? => {
            Ok(ValidateCallbackResult::Valid)
        }
        EntryTypes::MigratedFrom(_) => invalid("a migration proof must be a signed, whole record"),
        EntryTypes::Acting(a) if a.magic == pass_proof::ACTING_MAGIC => {
            Ok(ValidateCallbackResult::Valid)
        }
        EntryTypes::Acting(_) => invalid("not an acting record"),
        EntryTypes::Heartbeat(beat) if text_ok(&beat.note, NOTE_MAX) => {
            Ok(ValidateCallbackResult::Valid)
        }
        EntryTypes::Heartbeat(_) => invalid("heartbeat note must be 1-280 characters"),
    }
}

fn invalid(reason: &str) -> ExternResult<ValidateCallbackResult> {
    Ok(ValidateCallbackResult::Invalid(reason.to_string()))
}
