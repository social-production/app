//! Push relays (ADR 0150): always-on nodes, approved by the network's Support/Oppose, that wake
//! closed phone apps and sleeping browser accounts. A relay's node applies by writing its record
//! (its author is the relay); the whole network marks it (links from the relay to the voter,
//! never deleted, as for holding bodies). Each person publishes a route: the relays they use and
//! a notice key per device, so a sender can seal a notice for each device. Records are never
//! updated or deleted; a newer route link counts.

mod route;

use hdi::prelude::*;

pub use route::{DeviceKey, Route, DEVICES_MAX, DEVICE_ID_MAX, RELAYS_MAX};

/// Mark tags: `[OPPOSE]`, `[SUPPORT]` or `[NEUTRAL]` (the mark withdrawn).
pub const OPPOSE: u8 = 0;
pub const SUPPORT: u8 = 1;
pub const NEUTRAL: u8 = 2;
/// The path every relay hangs from, so readers list them with one read.
pub const RELAYS_PATH: &str = "push_relays";
/// Longest relay name ("Fitzroy library desktop") and area ("Melbourne, AU").
pub const NAME_MAX: usize = 60;

/// A relay's application, written by the relay node's own agent.
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct PushRelay {
    pub name: String,
    /// Where it runs, roughly, so people can pick one near them.
    pub area: String,
}

#[derive(Serialize, Deserialize)]
#[serde(tag = "type")]
#[hdk_entry_types]
#[unit_enum(UnitEntryTypes)]
pub enum EntryTypes {
    PushRelay(PushRelay),
}

#[derive(Serialize, Deserialize)]
#[hdk_link_types]
pub enum LinkTypes {
    /// `push_relays` path → a relay's application, by the relay.
    Relays,
    /// A relay's application → the agent marking it; tag `[OPPOSE]`, `[SUPPORT]` or `[NEUTRAL]`.
    RelayMarks,
    /// A person → themselves; tag: their `Route`. The newest counts.
    Routes,
}

#[hdk_extern]
pub fn genesis_self_check(_data: GenesisSelfCheckData) -> ExternResult<ValidateCallbackResult> {
    Ok(ValidateCallbackResult::Valid)
}

#[hdk_extern]
pub fn validate(op: Op) -> ExternResult<ValidateCallbackResult> {
    if let Some(reason) = migrate_proof::refused(&op, migrate_proof::Elsewhere::NOTHING)? {
        return invalid(reason);
    }
    match op.flattened::<EntryTypes, LinkTypes>()? {
        FlatOp::CreateEntry(OpEntry::CreateEntry { app_entry, .. })
        | FlatOp::CreateRecord(OpRecord::CreateEntry { app_entry, .. }) => match app_entry {
            EntryTypes::PushRelay(r) => validate_relay(&r),
        },
        FlatOp::CreateEntry(OpEntry::UpdateEntry { .. })
        | FlatOp::CreateRecord(OpRecord::UpdateEntry { .. }) => {
            invalid("relay records are never updated")
        }
        FlatOp::CreateRecord(OpRecord::DeleteEntry { .. }) => {
            invalid("relay records are never deleted")
        }
        FlatOp::Link(OpLink::CreateLink { link_type, action })
        | FlatOp::CreateRecord(OpRecord::CreateLink { link_type, action }) => {
            validate_link(link_type, &action)
        }
        FlatOp::Link(OpLink::DeleteLink { .. }) => {
            invalid("relay links are never taken back; a newer one counts")
        }
        _ => Ok(ValidateCallbackResult::Valid),
    }
}

fn validate_relay(r: &PushRelay) -> ExternResult<ValidateCallbackResult> {
    let fits = |s: &str| !s.trim().is_empty() && s.chars().count() <= NAME_MAX;
    if !fits(&r.name) || !fits(&r.area) {
        return invalid("a relay needs a name and an area, each at most 60 characters");
    }
    valid()
}

fn validate_link(
    link_type: LinkTypes,
    action: &TypedAction<CreateLinkData>,
) -> ExternResult<ValidateCallbackResult> {
    // A carried link is judged as its original author's (ADR 0146).
    let author = &migrate_proof::link_origin(action)?.author;
    let tag = pass_proof::own_tag(&action.tag);
    match link_type {
        LinkTypes::Relays => {
            let path = AnyLinkableHash::from(Path::from(RELAYS_PATH).path_entry_hash()?);
            if action.base_address != path || !tag.is_empty() {
                return invalid("relays hang from the push relays path, with no tag");
            }
            match relay_at(&action.target_address)? {
                Some((_, relay)) if &relay == author => valid(),
                _ => invalid("a relay is listed by itself"),
            }
        }
        LinkTypes::RelayMarks => {
            if action.target_address.clone().into_agent_pub_key().as_ref() != Some(author) {
                return invalid("a mark is written as yourself");
            }
            if relay_at(&action.base_address)?.is_none() {
                return invalid("marks are on a relay");
            }
            if !matches!(tag, [OPPOSE | SUPPORT | NEUTRAL]) {
                return invalid("a mark is support, oppose or neutral");
            }
            valid()
        }
        LinkTypes::Routes => route::validate(action, author),
    }
}

/// The relay application created at `hash`, with the relay's agent.
pub fn relay_at(hash: &AnyLinkableHash) -> ExternResult<Option<(PushRelay, AgentPubKey)>> {
    let Some(hash) = hash.clone().into_action_hash() else {
        return Ok(None);
    };
    let record = must_get_valid_record(hash)?;
    let relay: Option<PushRelay> = match record.entry().as_option() {
        Some(Entry::App(bytes)) => PushRelay::try_from(SerializedBytes::from(UnsafeBytes::from(
            bytes.bytes().clone(),
        )))
        .ok(),
        _ => None,
    };
    Ok(match relay {
        Some(r) => Some((r, migrate_proof::record_author(&record)?)),
        None => None,
    })
}

pub(crate) fn invalid(reason: &str) -> ExternResult<ValidateCallbackResult> {
    Ok(ValidateCallbackResult::Invalid(reason.to_string()))
}

pub(crate) fn valid() -> ExternResult<ValidateCallbackResult> {
    Ok(ValidateCallbackResult::Valid)
}
