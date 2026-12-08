//! Blocking a person (ADR 0133): a private entry on your own chain, so it syncs to your devices
//! and nobody else sees it. Your app folds their content away; votes and spaces are untouched.
//! Unblocking deletes the entry.

use hdi::prelude::*;

use crate::invalid;

#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Block {
    pub agent: AgentPubKey,
}

pub fn validate_create(
    block: &Block,
    action: &TypedAction<CreateData>,
) -> ExternResult<ValidateCallbackResult> {
    if &block.agent == action.author() {
        return invalid("you can't block yourself");
    }
    Ok(ValidateCallbackResult::Valid)
}
