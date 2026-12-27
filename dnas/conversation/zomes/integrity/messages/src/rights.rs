//! Who may do what in a chat, from the records a write cites (ADR 0043, 0045). Validators
//! need no lookups: a cited record was itself validated, so one step of the chain suffices.

use hdi::prelude::*;

use crate::{is_type, Invite, Leave, Manager, UnitEntryTypes};

pub(crate) fn decode<T: TryFrom<SerializedBytes, Error = SerializedBytesError>>(
    record: &Record,
) -> ExternResult<Option<T>> {
    record
        .entry()
        .to_app_option::<T>()
        .map_err(|e| wasm_error!(e))
}

/// `author` manages the chat: they are its creator (`by` is `None`), or `by` is the valid
/// `Leave` by which the previous manager handed the group to them, or a valid `Manager` grant
/// making them one (ADR 0122).
pub fn manages(
    author: &AgentPubKey,
    by: Option<&ActionHash>,
    creator: &AgentPubKey,
) -> ExternResult<bool> {
    let Some(by) = by else {
        return Ok(author == creator);
    };
    let record = must_get_valid_record(by.clone())?;
    if is_type(record.action(), UnitEntryTypes::Manager)? {
        return Ok(decode::<Manager>(&record)?.is_some_and(|m| m.on && &m.agent == author));
    }
    if !is_type(record.action(), UnitEntryTypes::Leave)? {
        return Ok(false);
    }
    Ok(decode::<Leave>(&record)?.is_some_and(|l| l.successor.as_ref() == Some(author)))
}

/// Whom an old grant makes a manager, as [`manages`] reads one here (ADR 0188).
#[must_use]
pub fn made_manager(grant: &migrate_proof::MigratedFrom) -> Option<AgentPubKey> {
    let bytes = SerializedBytes::from(UnsafeBytes::from(grant.entry.clone()?));
    if let Ok(m) = Manager::try_from(bytes.clone()) {
        return m.on.then_some(m.agent);
    }
    Leave::try_from(bytes).ok()?.successor
}

/// Whom an old `Invite` brings in (ADR 0188). A grant names someone too, but isn't one.
#[must_use]
pub fn invited(invite: &migrate_proof::MigratedFrom) -> Option<AgentPubKey> {
    if made_manager(invite).is_some() {
        return None;
    }
    let bytes = SerializedBytes::from(UnsafeBytes::from(invite.entry.clone()?));
    Invite::try_from(bytes).ok().map(|i| i.agent)
}

/// `author` was brought into the chat: they are its creator (`invite` is `None`), or
/// `invite` is a valid invitation naming them. A valid invitation was written by a manager.
pub fn member(
    author: &AgentPubKey,
    invite: Option<&ActionHash>,
    creator: &AgentPubKey,
) -> ExternResult<bool> {
    let Some(invite) = invite else {
        return Ok(author == creator);
    };
    let record = must_get_valid_record(invite.clone())?;
    if !is_type(record.action(), UnitEntryTypes::Invite)? {
        return Ok(false);
    }
    Ok(decode::<Invite>(&record)?.is_some_and(|i| &i.agent == author))
}

/// The author of `message`, when it is a message.
pub fn message_author(message: &ActionHash) -> ExternResult<Option<AgentPubKey>> {
    let record = must_get_valid_record(message.clone())?;
    if !is_type(record.action(), UnitEntryTypes::Message)? {
        return Ok(None);
    }
    Ok(Some(migrate_proof::record_author(&record)?))
}
