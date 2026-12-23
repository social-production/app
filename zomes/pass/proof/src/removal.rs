//! Taking a device away (ADR 0175): the person's key, which only the words make, signs that a
//! device no longer acts for them. Validators can't know of a removal that hasn't reached them, so
//! readers apply it: what the device wrote before stays, what it writes after is ignored.

use hdi::prelude::*;

use crate::{joining, person_in};

/// Most other devices a removal can name as kept (a link's tag is at most 1 KB).
pub const KEEP_MAX: usize = 12;

/// What a removal's link carries in its tag: base the person, target the device.
#[derive(Serialize, Deserialize, SerializedBytes, Clone, Debug, PartialEq, Eq)]
pub struct Removal {
    pub at: Timestamp,
    /// Devices the removed one had added, or that were added through it, which stay. Any other
    /// such device goes with it: a thief may have added one.
    pub keep: Vec<AgentPubKey>,
    pub signature: Signature,
    /// The removed device's last action that still counts in this network, as the device that
    /// wrote this link saw it. A later one is ignored whatever time it claims.
    pub last: Option<ActionHash>,
}

/// The bytes the person signs: the same in every network, so `last` isn't in them.
#[must_use]
pub fn removal_bytes(
    person: &AgentPubKey,
    device: &AgentPubKey,
    at: Timestamp,
    keep: &[AgentPubKey],
) -> Vec<u8> {
    let mut out = b"sp-removal/1".to_vec();
    out.extend_from_slice(person.get_raw_39());
    out.extend_from_slice(device.get_raw_39());
    out.extend_from_slice(&at.as_micros().to_be_bytes());
    for kept in keep {
        out.extend_from_slice(kept.get_raw_39());
    }
    out
}

impl Removal {
    #[must_use]
    pub fn from_tag(tag: &[u8]) -> Option<Self> {
        Self::try_from(SerializedBytes::from(UnsafeBytes::from(tag.to_vec()))).ok()
    }
}

/// A removal as readers apply it.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq, Eq)]
pub struct Cut {
    pub device: AgentPubKey,
    pub at: Timestamp,
    pub keep: Vec<AgentPubKey>,
    /// How far its chain still counts, if whoever removed it could see it.
    pub last_seq: Option<u32>,
}

/// Whether `action` no longer counts: its device was removed before it, or came through a removed
/// one that wasn't vouched for. `start` is the beginning of that device's chain, with its pass.
#[must_use]
pub fn cut_off(action: &Action, start: &Action, cuts: &[Cut]) -> bool {
    let device = action.author();
    if cuts.is_empty() || person_in(start, device).is_none() {
        return false;
    }
    if let Some(cut) = cuts.iter().find(|c| &c.device == device) {
        return match cut.last_seq {
            Some(last) => action.action_seq() > last,
            None => action.timestamp() > cut.at,
        };
    }
    let ActionData::AgentValidationPkg(pkg) = &start.data else {
        return false;
    };
    let Some(pass) = joining(pkg.membrane_proof.as_ref()).and_then(|j| j.pass) else {
        return false;
    };
    cuts.iter()
        .any(|cut| pass.steps.iter().any(|s| s.device == cut.device) && !cut.keep.contains(device))
}
