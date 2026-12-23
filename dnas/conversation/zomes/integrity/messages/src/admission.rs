//! Joining a chat needs its invitation (SEEDLESS D5 gap 1). Knowing a chat's seed isn't enough:
//! a joiner's membrane proof is an `Admission`, the inviter's signature over the seed and the
//! joiner's person key, so one invitation lets in all their devices (ADR 0175). Genesis checks the signature on the joiner's own device; peers check it again
//! when they validate the joiner's first action, along with the inviter's right to invite. The
//! creator needs none, and the inbox (no chat seed) lets everyone in.

use hdi::prelude::*;

use crate::{invalid, network, rights, Network};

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
}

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

/// The admission in `proof`, checked as far as the joiner's own device can: a signature by
/// the inviter over this chat and this agent. `Ok(None)` when no proof is needed.
fn signed(
    agent: &AgentPubKey,
    proof: Option<&MembraneProof>,
) -> ExternResult<Result<Option<(Admission, AgentPubKey)>, &'static str>> {
    let Network::Chat(creator, _) = network()? else {
        return Ok(Ok(None));
    };
    let (person, admission) = parts(agent, proof);
    if person == creator {
        return Ok(Ok(None));
    }
    let Some(admission) = admission else {
        return Ok(Err("joining a chat needs an invitation"));
    };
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
    Ok(Ok(Some((admission, creator))))
}

/// On the joiner's device, before anything is written.
pub fn self_check(data: &GenesisSelfCheckData) -> ExternResult<ValidateCallbackResult> {
    match signed(&data.agent_key, data.membrane_proof.as_ref())? {
        Ok(_) => Ok(ValidateCallbackResult::Valid),
        Err(reason) => invalid(reason),
    }
}

/// On every peer: the same, and an inviter who isn't the creator really manages the chat.
pub fn validate_joining(
    agent: &AgentPubKey,
    proof: Option<&MembraneProof>,
) -> ExternResult<ValidateCallbackResult> {
    match signed(agent, proof)? {
        Err(reason) => invalid(reason),
        Ok(None) => Ok(ValidateCallbackResult::Valid),
        Ok(Some((admission, creator))) => {
            if let Some((device, pass)) = &admission.device {
                let start = must_get_valid_record(pass.clone())?;
                if pass_proof::person_in(start.action(), device).as_ref()
                    != Some(&admission.inviter)
                {
                    return invalid("that device doesn't act for the inviter");
                }
            }
            if rights::manages(&admission.inviter, admission.by.as_ref(), &creator)? {
                Ok(ValidateCallbackResult::Valid)
            } else {
                invalid("only the chat's managers invite")
            }
        }
    }
}
