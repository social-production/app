//! Joining a chat needs its invitation (SEEDLESS D5 gap 1). Knowing a chat's seed isn't enough:
//! a joiner's membrane proof is an `Admission`, the inviter's signature over the seed and the
//! joiner's key. Genesis checks the signature on the joiner's own device; peers check it again
//! when they validate the joiner's first action, along with the inviter's right to invite. The
//! creator needs none, and the inbox (no chat seed) lets everyone in.

use hdi::prelude::*;

use crate::{invalid, network, rights, Network};

/// The membrane proof for one chat. `by` is how the inviter manages it, as on an `Invite`:
/// `None` for the creator, else their `Leave` hand-over or `Manager` grant (ADR 0045, 0122).
#[derive(Serialize, Deserialize, SerializedBytes, Debug, Clone)]
pub struct Admission {
    pub inviter: AgentPubKey,
    pub by: Option<ActionHash>,
    pub signature: Signature,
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
    if agent == &creator {
        return Ok(Ok(None));
    }
    let Some(proof) = proof else {
        return Ok(Err("joining a chat needs an invitation"));
    };
    let Ok(admission) = Admission::try_from(SerializedBytes::clone(proof)) else {
        return Ok(Err("that invitation can't be read"));
    };
    let seed = dna_info()?.modifiers.network_seed;
    let data = admitted(&seed, agent);
    if !verify_signature(admission.inviter.clone(), admission.signature.clone(), data)? {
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
            if rights::manages(&admission.inviter, admission.by.as_ref(), &creator)? {
                Ok(ValidateCallbackResult::Valid)
            } else {
                invalid("only the chat's managers invite")
            }
        }
    }
}
