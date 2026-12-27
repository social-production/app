//! Letting another device in, and the letterbox its devices share (ADR 0175). A signed-in device
//! signs the new one's pass and hands it the letterbox's key, sealed to it alone; the words aren't
//! needed. Taking a device away starts a new letterbox, handed to each device that stays the same way.

use std::collections::BTreeMap;

use acting::Opener;
use hdk::prelude::*;
use health_integrity::{Letterbox, LinkTypes};
use pass_proof::{link_bytes, signed_bytes, Joining, Step, STEPS_MAX};

const KIND: &str = "letterbox";

/// Sealed to one device's own key by another of the same person's.
#[derive(Serialize, Deserialize, Debug)]
struct Handed {
    to: AgentPubKey,
    by: AgentPubKey,
    data: XSalsa20Poly1305EncryptedData,
}

/// What a letterbox's key is made from, by turn.
type Seeds = Vec<(u32, Vec<u8>)>;

fn hand(to: AgentPubKey, seeds: &Seeds) -> ExternResult<Vec<u8>> {
    let by = agent_info()?.agent_initial_pubkey;
    let plain = ExternIO::encode(seeds).map_err(|e| wasm_error!(e))?.0;
    let data = ed_25519_x_salsa20_poly1305_encrypt(by.clone(), to.clone(), plain.into())?;
    Ok(ExternIO::encode(Handed { to, by, data })
        .map_err(|e| wasm_error!(e))?
        .0)
}

fn take(handed: &[u8]) -> Option<Seeds> {
    let handed: Handed = ExternIO(handed.to_vec()).decode().ok()?;
    if handed.to != agent_info().ok()?.agent_initial_pubkey {
        return None;
    }
    let data = ed_25519_x_salsa20_poly1305_decrypt(handed.to, handed.by, handed.data).ok()?;
    ExternIO(data.as_ref().to_vec()).decode().ok()
}

/// The letterbox seeds this device can read, by turn.
fn seeds() -> ExternResult<BTreeMap<u32, Vec<u8>>> {
    Ok(acting::kept::<u32, Vec<u8>>(KIND)?
        .into_iter()
        .map(|(_, turn, seed)| (turn, seed))
        .collect())
}

/// Note what a letterbox's key is made from, for handing to later devices. Only holders of that
/// letterbox can read it, so it tells nobody anything new.
#[hdk_extern]
pub fn keep_letterbox((turn, seed): (u32, Vec<u8>)) -> ExternResult<()> {
    if seeds()?.contains_key(&turn) {
        return Ok(());
    }
    acting::keep(KIND, turn, Some(seed))
}

/// What a new device joins with, for it alone.
#[derive(Serialize, Deserialize, Debug)]
pub struct Parcel {
    pub joining: Vec<u8>,
    pub letterbox: Vec<u8>,
    /// Over the new device's code (`pass_proof::link_bytes`): passes are public, so a server that
    /// lets a browser in needs this one to be meant for that browser, now.
    pub signature: Signature,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct AddInput {
    pub device: AgentPubKey,
    /// The code the new device shows.
    pub code: String,
}

/// Let `device` act for the caller too.
#[hdk_extern]
pub fn add_device(input: AddInput) -> ExternResult<Parcel> {
    let device = input.device;
    let this = agent_info()?.agent_initial_pubkey;
    let refuse = |why: &str| wasm_error!(WasmErrorInner::Guest(why.into()));
    let own = acting::joining(None, "")?
        .and_then(|j| Joining::try_from(j).ok())
        .ok_or_else(|| refuse("this account can't add devices"))?;
    let mut pass = own.pass.ok_or_else(|| refuse("no pass"))?;
    if pass.steps.len() >= STEPS_MAX {
        return Err(refuse(
            "log in with your 24 words on the new device instead",
        ));
    }
    let seeds: Seeds = seeds()?.into_iter().collect();
    if seeds.is_empty() {
        return Err(refuse(
            "log in with your 24 words on the new device instead",
        ));
    }
    let signature = sign_raw(this.clone(), signed_bytes(&pass.person, &device))?;
    pass.steps.push(Step {
        device: device.clone(),
        signature,
    });
    let joining = Joining {
        sp_joining: 1,
        pass: Some(pass),
        admission: None,
        letterbox: own.letterbox,
        network: None,
    };
    let joining = SerializedBytes::try_from(joining).map_err(|e| wasm_error!(e))?;
    Ok(Parcel {
        joining: joining.bytes().clone(),
        letterbox: hand(device, &seeds)?,
        signature: sign_raw(this, link_bytes(&input.code))?,
    })
}

/// The letterbox seeds in a parcel made for this device.
#[hdk_extern]
pub fn open_letterbox(handed: Vec<u8>) -> ExternResult<Seeds> {
    Ok(take(&handed).unwrap_or_default())
}

#[derive(Serialize, Deserialize, Debug)]
pub struct TurnInput {
    pub letterbox: Letterbox,
    /// Set in one network only (the directory), with the devices that stay.
    pub seed: Option<Vec<u8>>,
    pub keep: Vec<AgentPubKey>,
}

/// Name the person's next letterbox here, after a device was taken away. Returns nothing new to a
/// device that already did.
#[hdk_extern]
pub fn turn_letterbox(input: TurnInput) -> ExternResult<()> {
    let me = acting::me()?;
    let l = input.letterbox;
    if !crate::letterboxes_of(me.clone())?.contains(&l.key) {
        let mut tag = l.turn.to_be_bytes().to_vec();
        tag.extend_from_slice(&l.signature.0);
        acting::create_link(me.clone(), l.key, LinkTypes::Letterboxes, tag)?;
    }
    if let Some(seed) = input.seed {
        for device in input.keep {
            let handed = hand(device, &vec![(l.turn, seed.clone())])?;
            acting::create_link(me.clone(), me.clone(), LinkTypes::Notes, handed)?;
        }
    }
    Ok(())
}

/// The person's letterboxes as signed, to name in their other networks.
#[hdk_extern]
pub fn my_letterboxes(_: ()) -> ExternResult<Vec<Letterbox>> {
    let links = migrate_origin::get_links(
        LinkQuery::try_new(acting::me()?, LinkTypes::Letterboxes)?,
        GetStrategy::default(),
    )?;
    let mut found: Vec<Letterbox> = links
        .iter()
        .filter_map(|l| health_integrity::letterbox_in(&l.target, &l.tag.0))
        .collect();
    found.sort_by_key(|l| l.turn);
    found.dedup_by(|a, b| a.key == b.key);
    Ok(found)
}

/// Seeds other devices handed to this one that it has no key for yet.
#[hdk_extern]
pub fn letterbox_due(_: ()) -> ExternResult<Seeds> {
    let me = acting::me()?;
    let links = migrate_origin::get_links(
        LinkQuery::try_new(me.clone(), LinkTypes::Notes)?,
        GetStrategy::default(),
    )?;
    let known = seeds()?;
    let mut due: BTreeMap<u32, Vec<u8>> = BTreeMap::new();
    for link in links.into_iter().filter(|l| l.author == me) {
        for (turn, seed) in take(&link.tag.0).unwrap_or_default() {
            if !known.contains_key(&turn) {
                due.insert(turn, seed);
            }
        }
    }
    Ok(due.into_iter().collect())
}

/// Whether this device holds the key of the person's current letterbox.
#[hdk_extern]
pub fn letterbox_opens(_: ()) -> ExternResult<bool> {
    let me = acting::me()?;
    let sealed = acting::seal(&me, vec![1])?;
    Ok(Opener::new()?.open(&me, &sealed).is_some())
}
