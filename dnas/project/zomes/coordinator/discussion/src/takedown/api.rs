//! The API for what moderators remove from a space (ADR 0184).

use hdk::prelude::*;

use super::act::{self, Claim, PointerInput};
use super::behind::{self, Behind};
use crate::report_view::ModerationView;
use crate::scope::{enter, In};

/// Remove what this child abuse report is about, alone: founders and moderators people voted
/// for. Members' votes decide every other report.
#[hdk_extern]
pub fn remove_item(call: In<ActionHash>) -> ExternResult<ModerationView> {
    let report = enter(call)?;
    act::remove(&report)
}

/// Whether each removal the directory lists answers a real report here; the directory leaves out
/// the rest.
#[hdk_extern]
pub fn answers(claims: Vec<Claim>) -> ExternResult<Vec<bool>> {
    act::answers(claims)
}

/// Whether this whole space is removed now (the project zome asks before reading its charter).
#[hdk_extern]
pub fn space_removed(call: In<()>) -> ExternResult<bool> {
    enter(call)?;
    super::any_gone(&[crate::anchor()?])
}

/// The records behind a removed item, for the seed to erase its copies of them.
#[hdk_extern]
pub fn behind_removed(call: In<ActionHash>) -> ExternResult<Behind> {
    let item = enter(call)?;
    behind::read(&item)
}

/// Point this space at a removal exactly as given (see `identity.submit_takedown`): tests prove
/// that validators and readers refuse forged ones.
#[hdk_extern]
pub fn submit_takedown_pointer(call: In<PointerInput>) -> ExternResult<()> {
    let input = enter(call)?;
    act::submit_pointer(input)
}
