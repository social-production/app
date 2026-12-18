//! Validation helpers shared by the identity rules: verdicts, typed decoding and reading
//! the author's own chain (`must_get_agent_activity`), which every validator can reproduce.

use hdi::prelude::*;

use crate::{EntryTypes, UnitEntryTypes};

pub(crate) fn same_author(
    a: &AgentPubKey,
    b: &AgentPubKey,
    reason: &str,
) -> ExternResult<ValidateCallbackResult> {
    if a == b {
        Ok(ValidateCallbackResult::Valid)
    } else {
        invalid(reason)
    }
}

pub(crate) fn invalid(reason: &str) -> ExternResult<ValidateCallbackResult> {
    Ok(ValidateCallbackResult::Invalid(reason.to_string()))
}

/// Decode a record's entry using its declared entry type (never by guessing from bytes).
pub(crate) fn typed_entry(record: &Record) -> ExternResult<Option<EntryTypes>> {
    let Some(entry) = record.entry().as_option() else {
        return Ok(None);
    };
    let Some(def) = record.action().entry_type().and_then(|t| match t {
        EntryType::App(def) => Some(def.clone()),
        _ => None,
    }) else {
        return Ok(None);
    };
    EntryTypes::deserialize_from_type(def.zome_index, def.entry_index, entry)
}

/// The action before a create (every create has one: genesis comes first).
pub(crate) fn prev_action(action: &TypedAction<CreateData>) -> ExternResult<ActionHash> {
    prev_action_of(action.prev_action())
}

/// Any action's previous action (only the DNA action has none).
pub(crate) fn prev_action_of(prev: Option<&ActionHash>) -> ExternResult<ActionHash> {
    prev.cloned().ok_or_else(|| {
        wasm_error!(WasmErrorInner::Guest(
            "create without a previous action".into()
        ))
    })
}

/// Times of the author's `unit` creates in the `window_us` before `at` (this action's time,
/// its original's if migrated: ADR 0131), from their own chain. Migrated records count at
/// their original time too; their real time is never earlier, so the filter still finds them.
///
/// A record carried by someone else (ADR 0146) was already held to its cap on the old network,
/// and the carrier's chain says nothing about its author's, so it counts no earlier creates.
pub(crate) fn earlier_creates(
    action: &TypedAction<CreateData>,
    unit: UnitEntryTypes,
    window_us: i64,
    origin: &migrate_proof::Origin,
) -> ExternResult<Vec<i64>> {
    if &origin.author != action.author() {
        return Ok(Vec::new());
    }
    let at = origin.time;
    let since = at.as_micros() - window_us;
    let filter = ChainFilter::until_timestamp(prev_action(action)?, Timestamp::from_micros(since));
    let entry_type = EntryType::App(unit.try_into()?);
    let activity = must_get_agent_activity(action.author().clone(), filter)?;
    Ok(migrate_proof::activity_times(&activity)?
        .into_iter()
        .filter(|(a, _)| {
            a.entry_type() == Some(&entry_type) && matches!(a.data, ActionData::Create(_))
        })
        .map(|(_, t)| t.as_micros())
        .filter(|t| *t >= since)
        .collect())
}

/// The time to judge a create at (ADR 0131: a migrated record's original time).
pub(crate) fn create_origin<T: Serialize + std::fmt::Debug>(
    action: &TypedAction<CreateData>,
    entry: &T,
) -> ExternResult<migrate_proof::Origin> {
    migrate_proof::entry_origin(action, migrate_proof::Kind::Create, entry)
}
