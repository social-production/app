//! Joining a chat needs its invitation (SEEDLESS D5 gap 1). Knowing a chat's seed isn't enough:
//! a joiner's membrane proof is an `Admission`, the inviter's signature over the seed and the
//! joiner's person key, so one invitation lets in all their devices (ADR 0175). Genesis checks the signature on the joiner's own device; peers check it again
//! when they validate the joiner's first action, along with the inviter's right to invite. The
//! creator needs none, and the inbox (no chat seed) lets everyone in.
//!
//! A chat keeps its seed through a network reset (ADR 0131), and so its people, but an admission
//! names records of the old network. So one can bring what it names along: the inviter's pass, and
//! the grants that made them a manager, as they were signed there (ADR 0188). And once somebody is
//! in, their invitation is a record there, which is enough for their other devices ([`Listed`]).

use hdi::prelude::*;
use migrate_proof::MigratedFrom;

use crate::{invalid, is_type, network, rights, Network, UnitEntryTypes};

/// The membrane proof for one chat. `by` is how the inviter manages it, as on an `Invite`:
/// `None` for the creator, else their `Leave` hand-over or `Manager` grant (ADR 0045, 0122).
#[derive(Serialize, Deserialize, SerializedBytes, Debug, Clone)]
pub struct Admission {
    /// The person who invites.
    pub inviter: AgentPubKey,
    pub by: Option<ActionHash>,
    pub signature: Signature,
    /// The inviter's device that signed and its pass in this chat, when it isn't their own key
    /// (ADR 0175). The pass itself would be too long for an invitation.
    #[serde(default)]
    pub device: Option<(AgentPubKey, ActionHash)>,
    /// That pass itself, for a chat that moved to a new network.
    #[serde(default)]
    pub pass: Option<pass_proof::Pass>,
    /// In place of `by` there: what made the inviter a manager, then what made whoever did that
    /// one, back to the creator.
    #[serde(default)]
    pub grants: Vec<MigratedFrom>,
}

/// An admission for someone who is in the chat already: their `Invite` there, which a manager
/// wrote. For their devices that join after a network reset.
#[derive(Serialize, Deserialize, SerializedBytes, Debug, Clone)]
pub struct Listed {
    pub listed: ActionHash,
}

/// The same, after another reset: that `Invite` as it was signed, then what made its author a
/// manager, back to the creator, as in [`Admission::grants`].
#[derive(Serialize, Deserialize, SerializedBytes, Debug, Clone)]
pub struct Papers {
    pub papers: Vec<MigratedFrom>,
}

/// Most managers between an inviter and the creator.
pub const GRANTS_MAX: usize = 32;

/// Who a membrane proof lets in (the person of its pass, which the health zome checks, or the
/// key itself) and the admission in it.
fn parts(
    agent: &AgentPubKey,
    proof: Option<&MembraneProof>,
) -> (AgentPubKey, Option<SerializedBytes>) {
    match pass_proof::joining(proof) {
        Some(j) => (
            j.pass.map_or_else(|| agent.clone(), |p| p.person),
            j.admission
                .map(|a| SerializedBytes::from(UnsafeBytes::from(a))),
        ),
        None => (agent.clone(), proof.map(|p| SerializedBytes::clone(p))),
    }
}

/// What the inviter signs: the chat's seed and the person they let in.
#[must_use]
pub fn admitted(seed: &str, agent: &AgentPubKey) -> (String, AgentPubKey) {
    (seed.to_string(), agent.clone())
}

/// What a proof shows, checked as far as the joiner's own device can.
enum Shown {
    /// No proof is needed, or what is shown is whole by itself.
    Open,
    Admitted(Box<Admission>, AgentPubKey),
    Listed(ActionHash, AgentPubKey),
}

/// The admission in `proof`: a signature by the inviter over this chat and this agent.
fn shown(
    agent: &AgentPubKey,
    proof: Option<&MembraneProof>,
) -> ExternResult<Result<Shown, &'static str>> {
    let Network::Chat(creator, _) = network()? else {
        return Ok(Ok(Shown::Open));
    };
    let (person, admission) = parts(agent, proof);
    if person == creator {
        return Ok(Ok(Shown::Open));
    }
    let Some(admission) = admission else {
        return Ok(Err("joining a chat needs an invitation"));
    };
    if let Ok(Listed { listed }) = Listed::try_from(admission.clone()) {
        return Ok(Ok(Shown::Listed(listed, person)));
    }
    if let Ok(Papers { papers }) = Papers::try_from(admission.clone()) {
        let manager = match papers.first() {
            Some(first) if rights::invited(first).as_ref() == Some(&person) => {
                migrate_proof::sound(first)?.then(|| first.person())
            }
            _ => None,
        };
        return Ok(match manager {
            Some(manager) if granted(manager.clone(), &papers[1..], &creator)? => Ok(Shown::Open),
            _ => Err("that invitation isn't for this person and this chat"),
        });
    }
    let Ok(admission) = Admission::try_from(admission) else {
        return Ok(Err("that invitation can't be read"));
    };
    let seed = dna_info()?.modifiers.network_seed;
    let data = admitted(&seed, &person);
    let signer = admission
        .device
        .as_ref()
        .map_or(&admission.inviter, |(device, _)| device);
    if !verify_signature(signer.clone(), admission.signature.clone(), data)? {
        return Ok(Err("that invitation isn't for this person and this chat"));
    }
    if admission.by.is_none() && admission.inviter != creator {
        return Ok(Err("only the chat's managers invite"));
    }
    if let Some(pass) = &admission.pass {
        if pass.person != admission.inviter || pass_proof::check(pass, signer)?.is_err() {
            return Ok(Err("that device doesn't act for the inviter"));
        }
    }
    let manager = admission.inviter.clone();
    if !admission.grants.is_empty() && !granted(manager, &admission.grants, &creator)? {
        return Ok(Err("only the chat's managers invite"));
    }
    Ok(Ok(Shown::Admitted(Box::new(admission), creator)))
}

/// Whether `grants` make `manager` one: each is by the person the next one names, and the
/// last by the creator. Each was signed in this chat as it was before the reset, or its proof
/// isn't sound (`migrate_proof::begins_here`).
fn granted(
    mut manager: AgentPubKey,
    grants: &[MigratedFrom],
    creator: &AgentPubKey,
) -> ExternResult<bool> {
    if grants.len() > GRANTS_MAX {
        return Ok(false);
    }
    for grant in grants {
        if rights::made_manager(grant).as_ref() != Some(&manager) || !migrate_proof::sound(grant)? {
            return Ok(false);
        }
        manager = grant.person();
    }
    Ok(&manager == creator)
}

/// On the joiner's device, before anything is written.
pub fn self_check(data: &GenesisSelfCheckData) -> ExternResult<ValidateCallbackResult> {
    match shown(&data.agent_key, data.membrane_proof.as_ref())? {
        Ok(_) => Ok(ValidateCallbackResult::Valid),
        Err(reason) => invalid(reason),
    }
}

/// On every peer: the same, and what the admission names here is as it says.
pub fn validate_joining(
    agent: &AgentPubKey,
    proof: Option<&MembraneProof>,
) -> ExternResult<ValidateCallbackResult> {
    let (admission, creator) = match shown(agent, proof)? {
        Err(reason) => return invalid(reason),
        Ok(Shown::Open) => return Ok(ValidateCallbackResult::Valid),
        Ok(Shown::Listed(invite, person)) => return validate_listed(invite, &person),
        Ok(Shown::Admitted(admission, creator)) => (admission, creator),
    };
    if let (Some((device, pass)), None) = (&admission.device, &admission.pass) {
        let start = must_get_valid_record(pass.clone())?;
        if pass_proof::person_in(start.action(), device).as_ref() != Some(&admission.inviter) {
            return invalid("that device doesn't act for the inviter");
        }
    }
    if !admission.grants.is_empty()
        || rights::manages(&admission.inviter, admission.by.as_ref(), &creator)?
    {
        Ok(ValidateCallbackResult::Valid)
    } else {
        invalid("only the chat's managers invite")
    }
}

/// A valid `Invite` was written by a manager.
fn validate_listed(
    invite: ActionHash,
    person: &AgentPubKey,
) -> ExternResult<ValidateCallbackResult> {
    let record = must_get_valid_record(invite)?;
    let invited = is_type(record.action(), UnitEntryTypes::Invite)?
        && rights::decode::<crate::Invite>(&record)?.is_some_and(|i| &i.agent == person);
    if invited {
        Ok(ValidateCallbackResult::Valid)
    } else {
        invalid("that invitation is somebody else's")
    }
}
