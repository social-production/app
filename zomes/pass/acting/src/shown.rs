//! A pass outside this network's rules (ADR 0181): whose device a caller is, and the caller's own
//! pass to show to something that can't look it up, like a phone woken by a push.

use hdk::prelude::*;
use pass_proof::Pass;

/// The person `device` acts for: the one its pass names, else its own key. `None` while the start
/// of its chain hasn't reached this node.
pub fn person_of(device: &AgentPubKey) -> ExternResult<Option<AgentPubKey>> {
    Ok(super::start_of(device)?.map(|start| {
        pass_proof::person_in(start.action(), device).unwrap_or_else(|| device.clone())
    }))
}

/// This device's pass itself; `None` when its key is the person.
pub fn own_pass() -> ExternResult<Option<Pass>> {
    Ok(super::caller()?.joined_with.and_then(|j| j.pass))
}
