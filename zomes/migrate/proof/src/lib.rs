//! A migrated record's proof of its original (ADR 0131 amendment), shared by every integrity
//! zome.
//!
//! When a person's records move into a new network, each one is written right after a
//! `MigratedFrom` entry (health zome) holding the old signed action and the old entry. A
//! validator that applies a time rule asks [`time`] for the moment to judge a record at: the
//! original action's time if the record's previous action is such a proof, signed by the same
//! person, of the same kind of action, whose content is this record's with only hashes
//! swapped; otherwise the record's own time. A proof that doesn't fit is simply ignored, so it
//! can never make a record invalid, only judged at its own time.
//!
//! A proof may be signed by someone else than the record's writer: a *carried copy* (ADR 0146),
//! written by a node that brings another person's record across. [`origin`] then gives that
//! person as the author to judge the record as, with the original time.

use hdi::prelude::*;

/// Marks a `MigratedFrom` entry, so no other entry is mistaken for one.
pub const MAGIC: &str = "sp-migrated/1";

/// The old signed action and, for a create or update, the old entry's bytes.
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct MigratedFrom {
    pub magic: String,
    pub action: Action,
    pub signature: Signature,
    pub entry: Option<Vec<u8>>,
}

/// What kind of action a record is, which its proof must match.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Kind {
    Create,
    Update,
    Delete,
    CreateLink,
    DeleteLink,
}

impl Kind {
    fn of(action: &Action) -> Option<Self> {
        Some(match &action.data {
            ActionData::Create(_) => Self::Create,
            ActionData::Update(_) => Self::Update,
            ActionData::Delete(_) => Self::Delete,
            ActionData::CreateLink(_) => Self::CreateLink,
            ActionData::DeleteLink(_) => Self::DeleteLink,
            _ => return None,
        })
    }
}

/// What the record says, compared with the proof's original.
#[derive(Debug)]
pub enum Content<'a> {
    /// An app entry's bytes (create, update).
    Entry(&'a [u8]),
    /// A link's tag (create link).
    Tag(&'a [u8]),
    /// Nothing to compare (delete, delete link).
    Nothing,
}

/// The facts about a record a validator has, from a `TypedAction` or a fetched `Action`.
#[derive(Debug)]
pub struct Header<'a> {
    pub author: &'a AgentPubKey,
    pub timestamp: Timestamp,
    pub prev_action: Option<&'a ActionHash>,
    pub kind: Kind,
}

impl<'a> Header<'a> {
    #[must_use]
    pub fn typed<D>(action: &'a TypedAction<D>, kind: Kind) -> Self {
        Self {
            author: action.author(),
            timestamp: action.timestamp(),
            prev_action: action.prev_action(),
            kind,
        }
    }

    /// `None` for actions no time rule reads (genesis, capability grants and the like).
    #[must_use]
    pub fn of(action: &'a Action) -> Option<Self> {
        Some(Self {
            author: action.author(),
            timestamp: action.timestamp(),
            prev_action: action.prev_action(),
            kind: Kind::of(action)?,
        })
    }
}

/// Who wrote a record and when, as the rules judge it.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Origin {
    pub author: AgentPubKey,
    pub time: Timestamp,
    /// A copy someone else carried here (ADR 0146), held to chain limits where it was written.
    /// Another key alone doesn't mean that: a device with a pass writes as its person.
    pub carried: bool,
}

/// The original's author and time if the record carries a fitting proof, else its own.
pub fn origin(header: &Header<'_>, content: &Content<'_>) -> ExternResult<Origin> {
    origin_by(header, content, MUST)
}

/// What the action before a record can say about it.
#[allow(clippy::large_enum_variant)]
#[derive(Clone, Debug)]
pub enum Before {
    /// The record is a migrated one: here is its original.
    Migrated(MigratedFrom),
    /// The record (a delete) is by the person of this pass (ADR 0175).
    Acting(ActionHash),
}

/// How to look things up. Validators must get them ([`MUST`]); readers may not find them yet and
/// then show the record as it is (`migrate_origin`).
#[allow(missing_debug_implementations)]
#[derive(Clone, Copy)]
pub struct Lookup<'f> {
    pub before: &'f dyn Fn(&ActionHash) -> ExternResult<Option<Before>>,
    pub pass: &'f dyn Fn(&ActionHash) -> ExternResult<Option<Action>>,
}

pub const MUST: Lookup<'static> = Lookup {
    before: &before_at,
    pass: &pass_at,
};

fn before_at(hash: &ActionHash) -> ExternResult<Option<Before>> {
    Ok(before_in(&must_get_valid_record(hash.clone())?))
}

fn pass_at(hash: &ActionHash) -> ExternResult<Option<Action>> {
    Ok(Some(must_get_valid_record(hash.clone())?.action().clone()))
}

/// What `record` says about the action after it.
#[must_use]
pub fn before_in(record: &Record) -> Option<Before> {
    proof_in(record)
        .map(Before::Migrated)
        .or_else(|| pass_proof::acting_in(record).map(Before::Acting))
}

/// The person behind a record: its author's, when it cites their pass (ADR 0175).
fn person(
    header: &Header<'_>,
    content: &Content<'_>,
    acting: Option<ActionHash>,
    find: Lookup<'_>,
) -> ExternResult<AgentPubKey> {
    let cited = match content {
        Content::Entry(bytes) => pass_proof::cited_in_entry(bytes),
        Content::Tag(tag) => pass_proof::split_tag(tag).1,
        Content::Nothing => acting,
    };
    let Some(cited) = cited else {
        return Ok(header.author.clone());
    };
    Ok((find.pass)(&cited)?
        .and_then(|start| pass_proof::person_in(&start, header.author))
        .unwrap_or_else(|| header.author.clone()))
}

/// [`origin`], looking things up with `find`.
pub fn origin_by(
    header: &Header<'_>,
    content: &Content<'_>,
    find: Lookup<'_>,
) -> ExternResult<Origin> {
    let own = Origin {
        author: header.author.clone(),
        time: header.timestamp,
        carried: false,
    };
    let Some(prev) = header.prev_action else {
        return Ok(own);
    };
    let acting = match (find.before)(prev)? {
        Some(Before::Migrated(proof)) if fits(&proof, header, content)? => {
            return Ok(Origin {
                author: proof.action.author().clone(),
                time: proof.action.timestamp(),
                carried: proof.action.author() != header.author,
            });
        }
        Some(Before::Acting(pass)) => Some(pass),
        _ => None,
    };
    Ok(Origin {
        author: person(header, content, acting, find)?,
        ..own
    })
}

/// The time to judge a record at: its original's if it carries a fitting proof, else its own.
pub fn time(header: &Header<'_>, content: &Content<'_>) -> ExternResult<Timestamp> {
    Ok(origin(header, content)?.time)
}

/// The author to judge a record as: the original's (a carried copy, ADR 0146) or its own.
pub fn author(header: &Header<'_>, content: &Content<'_>) -> ExternResult<AgentPubKey> {
    Ok(origin(header, content)?.author)
}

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

/// The `MigratedFrom` in `record`, if that's what it is.
#[must_use]
pub fn proof_in(record: &Record) -> Option<MigratedFrom> {
    if !matches!(record.action().data, ActionData::Create(_)) {
        return None;
    }
    let Some(Entry::App(bytes)) = record.entry().as_option() else {
        return None;
    };
    let Ok(proof) = decode::<_, MigratedFrom>(bytes.bytes()) else {
        return None;
    };
    (proof.magic == MAGIC).then_some(proof)
}

fn fits(proof: &MigratedFrom, header: &Header<'_>, content: &Content<'_>) -> ExternResult<bool> {
    let old = &proof.action;
    if Kind::of(old) != Some(header.kind) || old.timestamp() > header.timestamp {
        return Ok(false);
    }
    let same = match (content, &old.data, &proof.entry) {
        (Content::Entry(new), _, Some(was)) => sp_migrate::same_but_hashes(was, new),
        (Content::Tag(new), ActionData::CreateLink(link), _) => {
            sp_migrate::same_but_hashes(&link.tag.0, new)
        }
        (Content::Nothing, _, None) => true,
        _ => false,
    };
    Ok(same && sound(proof)?)
}

/// `MigratedFrom` is the health zome's second entry type.
pub const ENTRY_INDEX: u8 = 1;

mod chain;
mod sound;
pub use chain::{
    action_author, action_origin, action_origin_by, action_time, activity_times, author_of,
    removes_own_entry, removes_own_link,
};
pub use sound::sound;
