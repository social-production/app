//! Blocking a person (ADR 0133): kept sealed, so all your devices know and nobody else does
//! (`acting::keep`, ADR 0175). The UI folds the blocked person's content away; votes and spaces
//! are untouched.

use hdk::prelude::*;

use crate::guest_error;

const KIND: &str = "block";

#[derive(Serialize, Deserialize, Debug)]
pub struct BlockView {
    pub agent: AgentPubKey,
    pub at: Timestamp,
}

/// The people you've blocked, newest first.
#[hdk_extern]
pub fn my_blocks(_: ()) -> ExternResult<Vec<BlockView>> {
    let kept: Vec<(Timestamp, AgentPubKey, bool)> = acting::kept(KIND)?;
    Ok(kept
        .into_iter()
        .rev()
        .map(|(at, agent, _)| BlockView { agent, at })
        .collect())
}

/// Block `agent`; blocking someone already blocked changes nothing.
#[hdk_extern]
pub fn block(agent: AgentPubKey) -> ExternResult<()> {
    if agent == acting::me()? {
        return Err(guest_error("You can't block yourself."));
    }
    if my_blocks(())?.iter().any(|b| b.agent == agent) {
        return Ok(());
    }
    acting::keep(KIND, agent, Some(true))
}

/// Unblock `agent`.
#[hdk_extern]
pub fn unblock(agent: AgentPubKey) -> ExternResult<()> {
    acting::keep(KIND, agent, None::<bool>)
}
