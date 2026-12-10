//! Founders (docs/plans/M1-identity.md): agents that start with Full standing so the vouch
//! chain can begin. Either listed in `dnas/directory/dna.yaml` properties (test networks), or
//! given a founding seat by the seed: the first `founding_seats` accounts it signs up (ADR 0135).
//! Both live in the DNA properties, so changing them changes the DNA hash: a new network.

use hdi::prelude::*;
use holo_hash::AgentPubKeyB64;

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Founder {
    pub name: String,
    /// Base64 agent key, e.g. "uhCAk…".
    pub agent: String,
}

#[dna_properties]
pub struct DirectoryProperties {
    pub kind: String,
    #[serde(default)]
    pub founders: Vec<Founder>,
    /// The seed's own agent key (base64), the only author of founding seats (ADR 0135).
    #[serde(default)]
    pub founding_key: Option<String>,
    /// How many founding seats that key may give, in the order its own chain records them.
    #[serde(default)]
    pub founding_seats: u32,
}

/// A founding seat: the seed's word that `agent` was one of the first accounts (ADR 0135).
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct FoundingSeat {
    pub agent: AgentPubKey,
}

/// Founder agent keys. A malformed key in dna.yaml is a build error, not a silent skip.
pub fn founder_agents() -> ExternResult<Vec<AgentPubKey>> {
    DirectoryProperties::try_from_dna_properties()?
        .founders
        .iter()
        .map(|f| {
            AgentPubKeyB64::from_b64_str(&f.agent)
                .map(AgentPubKey::from)
                .map_err(|e| wasm_error!(WasmErrorInner::Guest(format!("founder {}: {e}", f.name))))
        })
        .collect()
}

pub fn is_founder(agent: &AgentPubKey) -> ExternResult<bool> {
    Ok(founder_agents()?.contains(agent))
}

/// The agent allowed to give founding seats on this network, if any.
pub fn founding_key() -> ExternResult<Option<AgentPubKey>> {
    let props = DirectoryProperties::try_from_dna_properties()?;
    props
        .founding_key
        .map(|k| {
            AgentPubKeyB64::from_b64_str(&k)
                .map(AgentPubKey::from)
                .map_err(|e| wasm_error!(WasmErrorInner::Guest(format!("founding key: {e}"))))
        })
        .transpose()
}

/// A seat is valid when the founding key wrote it for someone else and has seats left: its own
/// chain holds fewer earlier seats than `founding_seats`, so the order is the seed's, not a race.
pub fn validate_seat(
    seat: &FoundingSeat,
    action: &TypedAction<CreateData>,
) -> ExternResult<ValidateCallbackResult> {
    let Some(key) = founding_key()? else {
        return crate::invalid("this network gives no founding seats");
    };
    // A carried seat is still the founding key's own (ADR 0146).
    let origin = crate::create_origin(action, seat)?;
    if origin.author != key {
        return crate::invalid("only the founding key gives founding seats");
    }
    if seat.agent == key {
        return crate::invalid("the founding key cannot seat itself");
    }
    let seats = DirectoryProperties::try_from_dna_properties()?.founding_seats;
    let since_start = origin.time.as_micros();
    let unit = crate::UnitEntryTypes::FoundingSeat;
    let earlier = crate::earlier_creates(action, unit, since_start, &origin)?;
    if earlier.len() >= seats as usize {
        return crate::invalid("every founding seat is already given");
    }
    Ok(ValidateCallbackResult::Valid)
}

/// The "founding" anchor's links to seats may only come from the founding key.
pub fn validate_seat_link(
    action: &TypedAction<CreateLinkData>,
) -> ExternResult<ValidateCallbackResult> {
    match founding_key()? {
        Some(key) if migrate_proof::link_origin(action)?.author == key => {
            Ok(ValidateCallbackResult::Valid)
        }
        _ => crate::invalid("only the founding key lists founding seats"),
    }
}

/// Who a seat record seats, and when it was given; `None` if the record isn't a seat.
pub fn seat_holder(hash: &ActionHash) -> ExternResult<Option<(AgentPubKey, Timestamp)>> {
    let record = must_get_valid_record(hash.clone())?;
    let Some(crate::EntryTypes::FoundingSeat(seat)) = crate::typed_entry(&record)? else {
        return Ok(None);
    };
    Ok(Some((seat.agent, migrate_proof::record_time(&record)?)))
}
