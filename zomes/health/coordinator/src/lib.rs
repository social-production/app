//! Health coordinator zome. Zome API used by the UI (`ui/src/lib/services/health.ts`)
//! and by the scenario tests (`tests/scenarios`).

mod adding;
mod announce;
mod devices;
mod notes;
pub use adding::{AddInput, Parcel, TurnInput};
pub use announce::*;
pub use devices::{DeviceView, SignedRemoval};

use hdk::prelude::*;
use health_integrity::{Acting, EntryTypes, Heartbeat, Letterbox, LinkTypes, Removal};
use pass_proof::Cut;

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
    let mut links = migrate_origin::get_links(
        LinkQuery::try_new(person, LinkTypes::Devices)?,
        GetStrategy::default(),
    )?;
    links.sort_by_key(|l| l.timestamp);
    Ok(links
        .into_iter()
        .filter_map(|l| l.target.into_agent_pub_key())
        .collect())
}

/// The keys `person`'s apps answer to, for signals: each device that listed itself and wasn't
/// removed, or their own key when they have none.
#[hdk_extern]
pub fn reach_of(person: AgentPubKey) -> ExternResult<Vec<AgentPubKey>> {
    let removed = cuts_of(vec![person.clone()])?.pop().unwrap_or_default();
    let mut devices = devices_of(person.clone())?;
    devices.retain(|d| !removed.iter().any(|cut| &cut.device == d));
    if devices.is_empty() {
        devices.push(person);
    }
    Ok(devices)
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
    let last = acting::activity(&input.device, &ChainQueryFilter::new())
        .into_values()
        .next_back();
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
    let inputs = people
        .into_iter()
        .map(|p| {
            LinkQuery::try_new(p, LinkTypes::Removals)
                .map(|q| GetLinksInput::from_query(q, GetStrategy::default()))
        })
        .collect::<ExternResult<Vec<_>>>()?;
    let found = HDK.with(|h| h.borrow().get_links(inputs))?;
    found.into_iter().map(cuts).collect()
}

fn cuts(links: Vec<Link>) -> ExternResult<Vec<Cut>> {
    let mut out: Vec<Cut> = Vec::new();
    for link in links {
        let removal = Removal::from_tag(acting::own_tag(&link.tag));
        let (Some(device), Some(removal)) = (link.target.into_agent_pub_key(), removal) else {
            continue;
        };
        let last_seq = match removal.last {
            Some(hash) => get(hash, GetOptions::default())?.map(|r| r.action().action_seq()),
            None => None,
        };
        match out.iter_mut().find(|c| c.device == device) {
            Some(cut) => {
                cut.at = cut.at.min(removal.at);
                cut.last_seq = match (cut.last_seq, last_seq) {
                    (Some(a), Some(b)) => Some(a.min(b)),
                    (a, b) => a.or(b),
                };
            }
            None => out.push(Cut {
                device,
                at: removal.at,
                keep: removal.keep,
                last_seq,
            }),
        }
    }
    Ok(out)
}

/// Every letterbox key `person` has named, the current one first.
#[hdk_extern]
pub fn letterboxes_of(person: AgentPubKey) -> ExternResult<Vec<AgentPubKey>> {
    let links = migrate_origin::get_links(
        LinkQuery::try_new(person, LinkTypes::Letterboxes)?,
        GetStrategy::default(),
    )?;
    let mut found: Vec<Letterbox> = links
        .iter()
        .filter_map(|l| health_integrity::letterbox_in(&l.target, &l.tag.0))
        .collect();
    found.sort_by(|a, b| b.turn.cmp(&a.turn).then_with(|| a.key.cmp(&b.key)));
    found.dedup_by(|a, b| a.key == b.key);
    Ok(found.into_iter().map(|l| l.key).collect())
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
