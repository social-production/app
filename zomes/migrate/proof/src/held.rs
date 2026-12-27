//! [`origin`] for what a validator or reader has in hand: a fetched record, or a typed action.

use hdi::prelude::*;

use crate::{origin, origin_by, time, Content, Header, Kind, Lookup, Origin, MUST};

/// The time of a fetched record (its entry or tag is in it).
pub fn record_time(record: &Record) -> ExternResult<Timestamp> {
    Ok(record_origin(record)?.time)
}

/// The author of a fetched record, as the rules judge it.
pub fn record_author(record: &Record) -> ExternResult<AgentPubKey> {
    Ok(record_origin(record)?.author)
}

/// The author and time of a fetched record (its entry or tag is in it).
pub fn record_origin(record: &Record) -> ExternResult<Origin> {
    record_origin_by(record, MUST)
}

/// [`record_origin`], finding the proof with `find` (see [`origin_by`]).
pub fn record_origin_by(record: &Record, find: Lookup<'_>) -> ExternResult<Origin> {
    let action = record.action();
    let Some(header) = Header::of(action) else {
        return Ok(Origin {
            author: action.author().clone(),
            time: action.timestamp(),
            carried: false,
            moved: false,
        });
    };
    let bytes = match record.entry().as_option() {
        Some(Entry::App(bytes)) => Some(bytes.bytes().clone()),
        _ => None,
    };
    let content = match (&action.data, &bytes) {
        (ActionData::CreateLink(link), _) => Content::Tag(&link.tag.0),
        (_, Some(bytes)) => Content::Entry(bytes),
        _ => Content::Nothing,
    };
    origin_by(&header, &content, find)
}

/// The time of a record a validator holds as a typed action and its typed entry.
pub fn entry_time<D, T: Serialize + std::fmt::Debug>(
    action: &TypedAction<D>,
    kind: Kind,
    entry: &T,
) -> ExternResult<Timestamp> {
    let bytes = encode(entry).map_err(|e| wasm_error!(e))?;
    time(&Header::typed(action, kind), &Content::Entry(&bytes))
}

/// The author and time of a record a validator holds as a typed action and its typed entry.
pub fn entry_origin<D, T: Serialize + std::fmt::Debug>(
    action: &TypedAction<D>,
    kind: Kind,
    entry: &T,
) -> ExternResult<Origin> {
    let bytes = encode(entry).map_err(|e| wasm_error!(e))?;
    origin(&Header::typed(action, kind), &Content::Entry(&bytes))
}

/// The author and time of a create a validator holds as a whole entry-types enum (the bytes
/// compared are the entry's own, as it is stored).
pub fn app_origin<D, E>(action: &TypedAction<D>, kind: Kind, entry: &E) -> ExternResult<Origin>
where
    for<'e> Entry: TryFrom<&'e E, Error = WasmError>,
{
    match Entry::try_from(entry)? {
        Entry::App(bytes) => origin(&Header::typed(action, kind), &Content::Entry(bytes.bytes())),
        _ => origin(&Header::typed(action, kind), &Content::Nothing),
    }
}

/// The time of a link a validator holds.
pub fn link_time(action: &TypedAction<CreateLinkData>) -> ExternResult<Timestamp> {
    Ok(link_origin(action)?.time)
}

/// The author and time of a link a validator holds.
pub fn link_origin(action: &TypedAction<CreateLinkData>) -> ExternResult<Origin> {
    origin(
        &Header::typed(action, Kind::CreateLink),
        &Content::Tag(&action.tag.0),
    )
}

/// The author and time of a delete or delete-link a validator holds.
pub fn removal_origin<D>(action: &TypedAction<D>, kind: Kind) -> ExternResult<Origin> {
    origin(&Header::typed(action, kind), &Content::Nothing)
}
