//! Health coordinator zome. Zome API used by the UI (`ui/src/lib/services/health.ts`)
//! and by the scenario tests (`tests/scenarios`).

mod adding;
mod announce;
mod carried;
mod devices;
mod notes;
pub use adding::{AddInput, Parcel, TurnInput};
pub use announce::*;
pub use devices::{DeviceView, SignedRemoval};

use hdk::prelude::*;
use health_integrity::{Acting, EntryTypes, Heartbeat, LinkTypes, Removal};
use pass_proof::{Cut, Place};

const ANCHOR: &str = "all_heartbeats";

/// Cheapest possible round trip: proves the client reached a running cell.
#[hdk_extern]
pub fn ping(_: ()) -> ExternResult<String> {
    Ok("pong".to_string())
}

/// A device with a pass lists itself under its person, so their other devices find it
/// (ADR 0175). Runs once, before this cell's first call.
#[hdk_extern]
pub fn init(_: ()) -> ExternResult<InitCallbackResult> {
    if acting::pass()?.is_some() {
        let device = agent_info()?.agent_initial_pubkey;
        let me = acting::me()?;
        acting::create_link(me.clone(), device, LinkTypes::Devices, ())?;
        if let Some(l) = acting::letterbox()? {
            let mut tag = l.turn.to_be_bytes().to_vec();
            tag.extend_from_slice(&l.signature.0);
            acting::create_link(me, l.key, LinkTypes::Letterboxes, tag)?;
        }
    }
    Ok(InitCallbackResult::Pass)
}

/// Every device that listed itself for `person`, oldest first.
#[hdk_extern]
pub fn devices_of(person: AgentPubKey) -> ExternResult<Vec<AgentPubKey>> {
    migrate_origin::devices_of(person)
}

/// The keys `person`'s apps answer to, for signals: each device that listed itself and wasn't
/// removed, or their own key when they have none.
#[hdk_extern]
pub fn reach_of(person: AgentPubKey) -> ExternResult<Vec<AgentPubKey>> {
    acting::reach(&[person])
}

/// The person a key acts for: the one its pass names, else itself.
#[hdk_extern]
pub fn person_of(device: AgentPubKey) -> ExternResult<AgentPubKey> {
    Ok(acting::start_of(&device)?
        .and_then(|start| pass_proof::person_in(start.action(), &device))
        .unwrap_or(device))
}

#[derive(Serialize, Deserialize, Debug)]
pub struct RemoveInput {
    pub device: AgentPubKey,
    pub at: Timestamp,
    pub keep: Vec<AgentPubKey>,
    /// By the caller's person key, over `pass_proof::removal_bytes`.
    pub signature: Signature,
}

/// Record in this network that the caller removed one of their devices. What it wrote so far, as
/// this device sees it, still counts.
#[hdk_extern]
pub fn remove_device(input: RemoveInput) -> ExternResult<ActionHash> {
    let seq = acting::activity(&input.device, &ChainQueryFilter::new())
        .into_keys()
        .next_back();
    let last = match (seq, acting::start_of(&input.device)?) {
        (Some(seq), Some(start)) => Some(Place {
            chain: start.action().timestamp(),
            seq,
        }),
        _ => None,
    };
    let removal = Removal {
        at: input.at,
        keep: input.keep,
        signature: input.signature,
        last,
    };
    let tag = SerializedBytes::try_from(removal).map_err(|e| wasm_error!(e))?;
    acting::create_link(
        acting::me()?,
        input.device,
        LinkTypes::Removals,
        tag.bytes().clone(),
    )
}

/// The devices each of `people` removed, as readers apply it (`migrate_origin`). The earliest
/// end counts when several devices wrote one down.
#[hdk_extern]
pub fn cuts_of(people: Vec<AgentPubKey>) -> ExternResult<Vec<Vec<Cut>>> {
    migrate_origin::cuts_of(people)
}

/// Every letterbox key `person` has named, the current one first.
#[hdk_extern]
pub fn letterboxes_of(person: AgentPubKey) -> ExternResult<Vec<AgentPubKey>> {
    migrate_origin::letterboxes_of(person)
}

/// Written right before a delete of something another of the caller's devices made (ADR 0175);
/// `acting::delete_link` and `delete_entry` call it.
#[hdk_extern]
pub fn say_who(pass: ActionHash) -> ExternResult<ActionHash> {
    create_entry(&EntryTypes::Acting(Acting {
        magic: pass_proof::ACTING_MAGIC.into(),
        pass,
    }))
}

#[hdk_extern]
pub fn post_heartbeat(note: String) -> ExternResult<ActionHash> {
    let hash = create_entry(&EntryTypes::Heartbeat(Heartbeat { note }))?;
    let anchor = Path::from(ANCHOR).path_entry_hash()?;
    create_link(anchor, hash.clone(), LinkTypes::AllHeartbeats, ())?;
    Ok(hash)
}

/// Heartbeat action hashes this node can currently see, oldest first.
#[hdk_extern]
pub fn list_heartbeats(_: ()) -> ExternResult<Vec<ActionHash>> {
    let anchor = Path::from(ANCHOR).path_entry_hash()?;
    let mut links = migrate_origin::get_links(
        LinkQuery::try_new(anchor, LinkTypes::AllHeartbeats)?,
        GetStrategy::default(),
    )?;
    links.sort_by_key(|link| link.timestamp);
    Ok(links
        .into_iter()
        .filter_map(|link| link.target.into_action_hash())
        .collect())
}

#[hdk_extern]
pub fn get_heartbeat(hash: ActionHash) -> ExternResult<Option<Record>> {
    get(hash, GetOptions::default())
}

#[cfg(test)]
mod tests {
    use super::LinkTypes;
    use health_integrity::UnitEntryTypes;
    use migrate_origin::HealthLink;

    /// Other zomes read these links by number (`migrate_origin::HealthLink`).
    #[test]
    fn link_numbers_match() {
        assert_eq!(LinkTypes::Devices as u8, HealthLink::Devices as u8);
        assert_eq!(LinkTypes::Letterboxes as u8, HealthLink::Letterboxes as u8);
        assert_eq!(LinkTypes::Notes as u8, HealthLink::Notes as u8);
        assert_eq!(LinkTypes::Removals as u8, HealthLink::Removals as u8);
        assert_eq!(LinkTypes::Carried as u8, HealthLink::Carried as u8);
    }

    /// Rules tell the proof before a moved record by these numbers, and by this zome coming first.
    #[test]
    fn entry_numbers_match() {
        assert_eq!(
            UnitEntryTypes::MigratedFrom as u8,
            migrate_proof::ENTRY_INDEX
        );
        assert_eq!(UnitEntryTypes::Moves as u8, migrate_proof::MOVES_INDEX);
        for dna in ["directory", "project", "conversation"] {
            let root = env!("CARGO_MANIFEST_DIR");
            let yaml = std::fs::read_to_string(format!("{root}/../../../dnas/{dna}/dna.yaml"));
            let yaml = yaml.expect("dna.yaml");
            let first = yaml.lines().find_map(|l| l.trim().strip_prefix("- name: "));
            assert_eq!(first, Some("health_integrity"), "{dna}");
        }
    }
}
