//! A person's own list of their devices (ADR 0175): what each is called and when it was last used is
//! a note only they can read; which devices there are, and which were removed, is on the network.

use std::collections::BTreeMap;

use hdk::prelude::*;
use health_integrity::{LinkTypes, Removal};

const KIND: &str = "device";
/// Longest name kept for a device.
const NAME_MAX: usize = 60;
/// A device says it was used at most this often.
const SEEN_GAP_US: i64 = 6 * 3600 * 1_000_000;

#[derive(Serialize, Deserialize, Debug)]
pub struct DeviceView {
    pub key: AgentPubKey,
    /// Empty until the device has said what it is.
    pub name: String,
    pub seen: Option<Timestamp>,
    pub this: bool,
    /// The devices it was let in through, first to last: taking one away takes this one too,
    /// unless it is kept.
    pub via: Vec<AgentPubKey>,
}

/// The devices `device` was let in through, from its pass.
fn via(device: &AgentPubKey) -> ExternResult<Vec<AgentPubKey>> {
    let Some(start) = acting::start_of(device)? else {
        return Ok(Vec::new());
    };
    let ActionData::AgentValidationPkg(start) = &start.action().data else {
        return Ok(Vec::new());
    };
    let pass = pass_proof::joining(start.membrane_proof.as_ref()).and_then(|j| j.pass);
    Ok(pass.map_or_else(Vec::new, |p| {
        p.steps
            .into_iter()
            .map(|s| s.device)
            .filter(|d| d != device)
            .collect()
    }))
}

/// Whether this device was taken away from its person (or came through one that was).
#[hdk_extern]
pub fn removed_here(_: ()) -> ExternResult<bool> {
    let this = agent_info()?.agent_initial_pubkey;
    let cuts = crate::cuts_of(vec![acting::me()?])?
        .pop()
        .unwrap_or_default();
    if cuts.is_empty() {
        return Ok(false);
    }
    Ok(gone(&this, &via(&this)?, &cuts))
}

/// `person`'s devices that no longer act for them.
#[hdk_extern]
pub fn gone_of(person: AgentPubKey) -> ExternResult<Vec<AgentPubKey>> {
    let cuts = crate::cuts_of(vec![person.clone()])?
        .pop()
        .unwrap_or_default();
    if cuts.is_empty() {
        return Ok(Vec::new());
    }
    let mut out: Vec<AgentPubKey> = cuts.iter().map(|c| c.device.clone()).collect();
    for device in crate::devices_of(person)? {
        if !out.contains(&device) && gone(&device, &via(&device)?, &cuts) {
            out.push(device);
        }
    }
    Ok(out)
}

fn gone(device: &AgentPubKey, via: &[AgentPubKey], cuts: &[pass_proof::Cut]) -> bool {
    cuts.iter()
        .any(|c| &c.device == device || (via.contains(&c.device) && !c.keep.contains(device)))
}

/// The caller's devices, removed ones left out: this one first, then the latest used.
#[hdk_extern]
pub fn my_devices(_: ()) -> ExternResult<Vec<DeviceView>> {
    let me = acting::me()?;
    let this = agent_info()?.agent_initial_pubkey;
    let mut keys = crate::reach_of(me.clone())?;
    if acting::pass()?.is_some() && !keys.contains(&this) {
        keys.push(this.clone());
    }
    keys.sort();
    keys.dedup();
    let mut notes: BTreeMap<AgentPubKey, (Timestamp, String)> = BTreeMap::new();
    for (at, key, name) in acting::kept::<AgentPubKey, String>(KIND)? {
        notes.insert(key, (at, name));
    }
    let cuts = crate::cuts_of(vec![me])?.pop().unwrap_or_default();
    let mut out: Vec<DeviceView> = Vec::new();
    for key in keys {
        let via = via(&key)?;
        if gone(&key, &via, &cuts) {
            continue;
        }
        let (seen, name) = notes
            .remove(&key)
            .map_or((None, String::new()), |(at, name)| (Some(at), name));
        out.push(DeviceView {
            this: key == this,
            key,
            name,
            seen,
            via,
        });
    }
    out.sort_by_key(|d| (!d.this, std::cmp::Reverse(d.seen)));
    Ok(out)
}

/// Say what this device is called, and that it is in use. Writes only when the name changed or it
/// last said so a while ago.
#[hdk_extern]
pub fn note_device(name: String) -> ExternResult<()> {
    let name: String = name.trim().chars().take(NAME_MAX).collect();
    let this = agent_info()?.agent_initial_pubkey;
    let now = sys_time()?.as_micros();
    let fresh = acting::kept::<AgentPubKey, String>(KIND)?
        .into_iter()
        .any(|(at, key, was)| key == this && was == name && now - at.as_micros() < SEEN_GAP_US);
    if fresh {
        return Ok(());
    }
    acting::keep(KIND, this, Some(name))
}

/// A removal as signed, to write down in the person's other networks too.
#[derive(Serialize, Deserialize, Debug)]
pub struct SignedRemoval {
    pub device: AgentPubKey,
    pub at: Timestamp,
    pub keep: Vec<AgentPubKey>,
    pub signature: Signature,
}

/// The removals the caller has signed, as this network has them.
#[hdk_extern]
pub fn my_removals(_: ()) -> ExternResult<Vec<SignedRemoval>> {
    let links = migrate_origin::get_links(
        LinkQuery::try_new(acting::me()?, LinkTypes::Removals)?,
        GetStrategy::default(),
    )?;
    let mut out: Vec<SignedRemoval> = Vec::new();
    for link in links {
        let removal = Removal::from_tag(&link.tag.0);
        let (Some(device), Some(removal)) = (link.target.into_agent_pub_key(), removal) else {
            continue;
        };
        if !out.iter().any(|r| r.device == device) {
            out.push(SignedRemoval {
                device,
                at: removal.at,
                keep: removal.keep,
                signature: removal.signature,
            });
        }
    }
    Ok(out)
}
