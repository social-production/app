//! The caller as a person (ADR 0175). Use `me` for who someone is; keep `agent_info` for what
//! belongs to this device: its own chain, encryption, signals.

use std::cell::RefCell;

use hdk::prelude::*;

#[derive(Clone)]
struct Caller {
    person: AgentPubKey,
    pass: Option<ActionHash>,
}

thread_local! {
    /// Read once per zome call (each call has its own instance).
    static CALLER: RefCell<Option<Caller>> = const { RefCell::new(None) };
}

fn caller() -> ExternResult<Caller> {
    if let Some(known) = CALLER.with(|c| c.borrow().clone()) {
        return Ok(known);
    }
    let device = agent_info()?.agent_initial_pubkey;
    let start = query(ChainQueryFilter::new().action_type(ActionType::AgentValidationPkg))?;
    let passed = start.first().and_then(|r| {
        let person = pass_proof::person_in(r.action(), &device)?;
        Some((person, r.action_address().clone()))
    });
    let caller = match passed {
        Some((person, pass)) => Caller {
            person,
            pass: Some(pass),
        },
        None => Caller {
            person: device,
            pass: None,
        },
    };
    CALLER.with(|c| *c.borrow_mut() = Some(caller.clone()));
    Ok(caller)
}

/// The person calling: the same on all their devices.
pub fn me() -> ExternResult<AgentPubKey> {
    Ok(caller()?.person)
}

/// What this device's records cite; `None` when its key is the person.
pub fn pass() -> ExternResult<Option<ActionHash>> {
    Ok(caller()?.pass)
}

/// A link tag that cites the caller's pass.
pub fn tag(own: impl Into<Vec<u8>>) -> ExternResult<LinkTag> {
    Ok(pass_proof::tag_citing(own.into(), pass()?.as_ref()))
}
