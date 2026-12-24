//! Health integrity zome, included in every DNA. A `Heartbeat` is an immutable note
//! linked from a global anchor; the platform check (M0) and network monitoring use it
//! to prove authoring, validation and gossip work between two nodes. It also holds each
//! migrated record's proof of its original (`MigratedFrom`, ADR 0131), since every DNA has it.

use hdi::prelude::*;
pub use migrate_proof::{MigratedFrom, Moves};
use pass_proof::KEEP_MAX;
pub use pass_proof::{Acting, Letterbox, Removal};
use sp_core::limits::{text_ok, NOTE_MAX};

#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Heartbeat {
    pub note: String,
}

/// Records of a person's that others moved to this network before they came back (ADR 0188). They
/// are on whoever carried them's chain, so the person's own devices find them through this.
#[hdk_entry_helper]
#[derive(Clone, PartialEq, Eq)]
pub struct Carried {
    pub records: Vec<CarriedRecord>,
}

/// Enough to know whether a question about someone's own chain is about this one.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq, Eq)]
pub struct CarriedRecord {
    pub hash: ActionHash,
    pub kind: ActionType,
    pub entry_type: Option<EntryType>,
}

/// Most records one `Carried` lists.
pub const CARRIED_MAX: usize = 500;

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
    Moves(Moves),
    Carried(Carried),
}

#[derive(Serialize, Deserialize)]
#[hdk_link_types]
pub enum LinkTypes {
    AllHeartbeats,
    /// A person -> one of their devices, written by that device as it joins (ADR 0175).
    Devices,
    /// A person -> their letterbox key; the tag is its turn and their signature (ADR 0175).
    Letterboxes,
    /// A person -> themselves; the tag is something only they can read, sealed to their own
    /// letterbox (read marks, chat settings, blocks), so it follows them to every device.
    Notes,
    /// A person -> a device they removed; the tag is a `Removal` (ADR 0175).
    Removals,
    /// A person -> a list of their records others carried here (`Carried`, ADR 0188).
    Carried,
}

#[hdk_extern]
pub fn genesis_self_check(data: GenesisSelfCheckData) -> ExternResult<ValidateCallbackResult> {
    let seed = dna_info()?.modifiers.network_seed;
    pass_proof::check_joining(&data.agent_key, data.membrane_proof.as_ref(), &seed)
}

#[hdk_extern]
pub fn validate(op: Op) -> ExternResult<ValidateCallbackResult> {
    if let Some(reason) = migrate_proof::refused(&op, &[])? {
        return invalid(reason);
    }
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
        FlatOp::Link(OpLink::CreateLink {
            link_type: LinkTypes::Letterboxes,
            action,
        })
        | FlatOp::CreateRecord(OpRecord::CreateLink {
            link_type: LinkTypes::Letterboxes,
            action,
        }) => validate_letterbox(&action),
        FlatOp::Link(OpLink::CreateLink {
            link_type: LinkTypes::Removals,
            action,
        })
        | FlatOp::CreateRecord(OpRecord::CreateLink {
            link_type: LinkTypes::Removals,
            action,
        }) => validate_removal(&action),
        FlatOp::Link(OpLink::CreateLink {
            link_type: LinkTypes::Notes,
            action,
        })
        | FlatOp::CreateRecord(OpRecord::CreateLink {
            link_type: LinkTypes::Notes,
            action,
        }) => validate_note(&action),
        FlatOp::Link(OpLink::CreateLink {
            link_type: LinkTypes::Carried,
            action,
        })
        | FlatOp::CreateRecord(OpRecord::CreateLink {
            link_type: LinkTypes::Carried,
            action,
        }) => {
            let person = action.base_address.clone().into_agent_pub_key();
            if person == Some(migrate_proof::link_origin(&action)?.author) {
                Ok(ValidateCallbackResult::Valid)
            } else {
                invalid("people list only what is their own")
            }
        }
        FlatOp::Link(OpLink::DeleteLink {
            link_type: LinkTypes::Notes,
            action,
            ..
        }) => {
            if migrate_proof::removes_own_link(&action)? {
                Ok(ValidateCallbackResult::Valid)
            } else {
                invalid("only its writer takes a note back")
            }
        }
        // Judged here, by the link's type, and not again as a record.
        FlatOp::Link(OpLink::DeleteLink { .. }) => invalid("heartbeat links are permanent"),
        FlatOp::AgentActivity(OpActivity::AgentValidationPkg {
            membrane_proof,
            action,
        }) => {
            let seed = dna_info()?.modifiers.network_seed;
            pass_proof::check_joining(action.author(), membrane_proof.as_ref(), &seed)
        }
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

/// The letterbox a `Letterboxes` link names. The person's signature makes it theirs, so any of
/// their devices may write it.
#[must_use]
pub fn letterbox_in(target: &AnyLinkableHash, tag: &[u8]) -> Option<Letterbox> {
    let (turn, signature) = tag.split_first_chunk::<4>()?;
    Some(Letterbox {
        key: target.clone().into_agent_pub_key()?,
        turn: u32::from_be_bytes(*turn),
        signature: Signature(signature.try_into().ok()?),
    })
}

fn validate_letterbox(
    action: &TypedAction<CreateLinkData>,
) -> ExternResult<ValidateCallbackResult> {
    let person = action.base_address.clone().into_agent_pub_key();
    let named = letterbox_in(&action.target_address, pass_proof::own_tag(&action.tag));
    match (person, named) {
        (Some(person), Some(l)) if pass_proof::letterbox_signed(&person, &l)? => {
            Ok(ValidateCallbackResult::Valid)
        }
        _ => invalid("a letterbox is signed by its person"),
    }
}

/// A removal is the person's, by their signature, and one of their own devices writes it down: how
/// far the removed device still counts isn't in what they signed, and a stranger could copy the rest
/// to make everything that device ever wrote disappear.
fn validate_removal(action: &TypedAction<CreateLinkData>) -> ExternResult<ValidateCallbackResult> {
    let person = action.base_address.clone().into_agent_pub_key();
    let device = action.target_address.clone().into_agent_pub_key();
    let removal = Removal::from_tag(pass_proof::own_tag(&action.tag));
    let (Some(person), Some(device), Some(removal)) = (person, device, removal) else {
        return invalid("a removal names a person's device");
    };
    if removal.keep.len() > KEEP_MAX {
        return invalid("a removal keeps at most 12 other devices");
    }
    let data = pass_proof::removal_bytes(&person, &device, removal.at, &removal.keep);
    if migrate_proof::link_origin(action)?.author != person {
        return invalid("a removal is written down by the person's own device");
    }
    if !verify_signature_raw(person, removal.signature, data)? {
        return invalid("a removal is signed with the person's words");
    }
    Ok(ValidateCallbackResult::Valid)
}

/// Bytes of a sealed note, within Holochain's 1 KB for a tag.
pub const SEALED_NOTE_MAX: usize = 900;

fn validate_note(action: &TypedAction<CreateLinkData>) -> ExternResult<ValidateCallbackResult> {
    let me = AnyLinkableHash::from(migrate_proof::link_origin(action)?.author);
    if action.base_address != me || action.target_address != me {
        return invalid("a note is a person's own");
    }
    if pass_proof::own_tag(&action.tag).len() > SEALED_NOTE_MAX {
        return invalid("a note is too long");
    }
    Ok(ValidateCallbackResult::Valid)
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
        // What it says is checked where it is used (`migrate_proof::moved_copy`).
        EntryTypes::Moves(m) if m.magic == migrate_proof::MOVES_MAGIC => {
            Ok(ValidateCallbackResult::Valid)
        }
        EntryTypes::Moves(_) => invalid("not a list of moves"),
        // Readers check that each is the person's own.
        EntryTypes::Carried(c) if c.records.len() <= CARRIED_MAX => {
            Ok(ValidateCallbackResult::Valid)
        }
        EntryTypes::Carried(_) => invalid("a list of carried records is too long"),
        EntryTypes::Heartbeat(beat) if text_ok(&beat.note, NOTE_MAX) => {
            Ok(ValidateCallbackResult::Valid)
        }
        EntryTypes::Heartbeat(_) => invalid("heartbeat note must be 1-280 characters"),
    }
}

fn invalid(reason: &str) -> ExternResult<ValidateCallbackResult> {
    Ok(ValidateCallbackResult::Invalid(reason.to_string()))
}
