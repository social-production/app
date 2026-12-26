//! One person, several devices (ADR 0175). A person's key signs a pass for a device's key; that
//! device may sign one for the next. The pass is the membrane proof, so it sits at the start of
//! the device's chain in every DNA and is checked once, when the device joins. Records cite that
//! action, and the rules then read the person instead of the device. A key without a pass is its
//! own person.

use hdi::prelude::*;
use holochain_serialized_bytes::decode;

mod carried;
mod removal;
pub use carried::{Carried, CarriedRecord, CARRIED_MAX};
pub use removal::{cut_off, removal_bytes, Cut, Place, Removal, KEEP_MAX};

/// Passes in a row: a device added by a device added by a device.
pub const STEPS_MAX: usize = 8;

/// One signature: whoever comes before (the person, then each device) lets `device` in.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq, Eq)]
pub struct Step {
    pub device: AgentPubKey,
    pub signature: Signature,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq, Eq)]
pub struct Pass {
    pub person: AgentPubKey,
    pub steps: Vec<Step>,
}

/// A person's letterbox key, made from their words and kept by each of their devices: what is
/// sealed to it opens on all of them, later ones included. A new one (the next `turn`) shuts out
/// a removed device. An ed25519 key like any other, so the keystore and `hdk` can use it.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq, Eq)]
pub struct Letterbox {
    pub key: AgentPubKey,
    pub turn: u32,
    /// By the person's key, which only the words make.
    pub signature: Signature,
}

/// The bytes a person signs to name their letterbox.
#[must_use]
pub fn letterbox_bytes(person: &AgentPubKey, key: &AgentPubKey, turn: u32) -> Vec<u8> {
    let mut out = b"sp-letterbox/1".to_vec();
    out.extend_from_slice(person.get_raw_39());
    out.extend_from_slice(key.get_raw_39());
    out.extend_from_slice(&turn.to_be_bytes());
    out
}

pub fn letterbox_signed(person: &AgentPubKey, l: &Letterbox) -> ExternResult<bool> {
    let data = letterbox_bytes(person, &l.key, l.turn);
    verify_signature_raw(person.clone(), l.signature.clone(), data)
}

/// The membrane proof: a pass, and in a chat the person's admission. `sp_joining` tells it from
/// anything else.
#[derive(Serialize, Deserialize, SerializedBytes, Clone, Debug)]
pub struct Joining {
    pub sp_joining: u8,
    #[serde(default)]
    pub pass: Option<Pass>,
    #[serde(default)]
    pub admission: Option<Vec<u8>>,
    /// The person's letterbox, for the device to make known where it joins.
    #[serde(default)]
    pub letterbox: Option<Letterbox>,
    /// The chat or private project this is for ([`own_network`]). The start of a device's chain
    /// is signed with this in it, so after a reset nobody can pass off what someone wrote in one
    /// chat as written in another (ADR 0188).
    #[serde(default)]
    pub network: Option<String>,
}

/// `seed` when it is a chat's or a private project's own: those begin with who made them. The
/// networks everyone is in have none, and a chat keeps its seed through a network reset.
#[must_use]
pub fn own_network(seed: &str) -> Option<&str> {
    seed.starts_with("uhCAk").then_some(seed)
}

/// The bytes a step signs. Raw, so an app can sign them without a conductor.
#[must_use]
pub fn signed_bytes(person: &AgentPubKey, device: &AgentPubKey) -> Vec<u8> {
    let mut out = b"sp-pass/1".to_vec();
    out.extend_from_slice(person.get_raw_39());
    out.extend_from_slice(device.get_raw_39());
    out
}

/// The bytes a device signs to let in whoever shows `code`.
#[must_use]
pub fn link_bytes(code: &str) -> Vec<u8> {
    let mut out = b"sp-link/1".to_vec();
    out.extend_from_slice(code.as_bytes());
    out
}

/// The joining data in a membrane proof, if that's what it is.
#[must_use]
pub fn joining(proof: Option<&MembraneProof>) -> Option<Joining> {
    Joining::try_from(SerializedBytes::clone(proof?)).ok()
}

/// Whether `pass` lets `device` act for its person: every signature in turn.
pub fn check(pass: &Pass, device: &AgentPubKey) -> ExternResult<Result<(), &'static str>> {
    if pass.steps.is_empty() || pass.steps.len() > STEPS_MAX {
        return Ok(Err("a pass has 1 to 8 steps"));
    }
    if pass.steps.last().map(|s| &s.device) != Some(device) {
        return Ok(Err("that pass is for another device"));
    }
    let mut signer = &pass.person;
    for step in &pass.steps {
        let data = signed_bytes(&pass.person, &step.device);
        if !verify_signature_raw(signer.clone(), step.signature.clone(), data)? {
            return Ok(Err("that pass isn't signed by its person"));
        }
        signer = &step.device;
    }
    Ok(Ok(()))
}

/// The join check for a membrane proof, in the network with `seed`; one without a pass is not this
/// rule's business.
pub fn check_joining(
    device: &AgentPubKey,
    proof: Option<&MembraneProof>,
    seed: &str,
) -> ExternResult<ValidateCallbackResult> {
    let Some(joining) = joining(proof) else {
        return Ok(ValidateCallbackResult::Valid);
    };
    if joining.network.as_deref() != own_network(seed) {
        return Ok(ValidateCallbackResult::Invalid(
            "that pass was made out for another network".into(),
        ));
    }
    let Some(pass) = joining.pass else {
        return Ok(ValidateCallbackResult::Valid);
    };
    Ok(match check(&pass, device)? {
        Ok(()) => ValidateCallbackResult::Valid,
        Err(reason) => ValidateCallbackResult::Invalid(reason.into()),
    })
}

/// The person `author` acts for, when `action` is the start of that author's own chain with a
/// pass. Someone else's pass gives `None`: citing it changes nothing.
#[must_use]
pub fn person_in(action: &Action, author: &AgentPubKey) -> Option<AgentPubKey> {
    if action.author() != author {
        return None;
    }
    joined(action)?.pass.map(|p| p.person)
}

/// The pass in the start of a device's chain, whoever's it is.
#[must_use]
pub fn joined(start: &Action) -> Option<Joining> {
    match &start.data {
        ActionData::AgentValidationPkg(start) => joining(start.membrane_proof.as_ref()),
        _ => None,
    }
}

/// The pass an entry cites in its `pass` field.
#[must_use]
pub fn cited_in_entry(bytes: &[u8]) -> Option<ActionHash> {
    #[derive(Deserialize, Debug)]
    struct Cites {
        #[serde(default)]
        pass: Option<ActionHash>,
    }
    decode::<_, Cites>(bytes).ok()?.pass
}

/// Ends a link tag that cites a pass: the pass's 39 bytes come right before it.
const TAG_END: &[u8] = b"\xffsp-pass";

/// `tag` with a citation at its end.
#[must_use]
pub fn tag_citing(mut tag: Vec<u8>, pass: Option<&ActionHash>) -> LinkTag {
    if let Some(pass) = pass {
        tag.extend_from_slice(pass.get_raw_39());
        tag.extend_from_slice(TAG_END);
    }
    LinkTag(tag)
}

/// A tag's own bytes, and the pass it cites.
#[must_use]
pub fn split_tag(tag: &[u8]) -> (&[u8], Option<ActionHash>) {
    let Some(rest) = tag.strip_suffix(TAG_END) else {
        return (tag, None);
    };
    let Some(at) = rest.len().checked_sub(39) else {
        return (tag, None);
    };
    let (own, hash) = rest.split_at(at);
    match ActionHash::try_from_raw_39(hash.to_vec()) {
        Ok(hash) => (own, Some(hash)),
        Err(_) => (tag, None),
    }
}

/// Marks an `Acting` entry.
pub const ACTING_MAGIC: &str = "sp-acting/1";

/// Written right before a delete, which has nowhere to cite a pass itself.
#[hdk_entry_helper]
#[derive(Clone, PartialEq, Eq)]
pub struct Acting {
    pub magic: String,
    pub pass: ActionHash,
}

/// The pass cited by an `Acting` record.
#[must_use]
pub fn acting_in(record: &Record) -> Option<ActionHash> {
    let Some(Entry::App(bytes)) = record.entry().as_option() else {
        return None;
    };
    let acting = decode::<_, Acting>(bytes.bytes()).ok()?;
    (acting.magic == ACTING_MAGIC).then_some(acting.pass)
}

/// A link tag without its citation: what the link itself says.
#[must_use]
pub fn own_tag(tag: &LinkTag) -> &[u8] {
    split_tag(&tag.0).0
}

/// Entry types that carry their writer's pass (`cites!` implements it).
pub trait Cites {
    fn cite(&mut self, pass: Option<ActionHash>);
}

/// Implements [`Cites`] for an entry-types enum: the variants named have a `pass` field; the
/// rest (private entries, content anyone may write) don't need one.
#[macro_export]
macro_rules! cites {
    ($entries:ident: $($variant:ident),+ $(,)?) => {
        impl $crate::Cites for $entries {
            fn cite(&mut self, pass: Option<ActionHash>) {
                #[allow(unreachable_patterns)]
                match self {
                    $(Self::$variant(entry) => entry.pass = pass,)+
                    _ => {}
                }
            }
        }
    };
}

/// The pass a fetched record cites itself (a delete's is on the action before it).
#[must_use]
pub fn cited_by(record: &Record) -> Option<ActionHash> {
    if let ActionData::CreateLink(link) = &record.action().data {
        return split_tag(&link.tag.0).1;
    }
    match record.entry().as_option() {
        Some(Entry::App(bytes)) => cited_in_entry(bytes.bytes()),
        _ => None,
    }
}
