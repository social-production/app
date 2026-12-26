//! A migrated record's proof of its original (ADR 0131 amendment), shared by every integrity
//! zome.
//!
//! When a person's records move into a new network, each one is written right after a
//! `MigratedFrom` entry (health zome) holding the old signed action and the old entry. A
//! validator that applies a time rule asks [`time`] for the moment to judge a record at: the
//! original action's time after such a proof, otherwise the record's own.
//!
//! A proof may be signed by someone else than the record's writer: a *carried copy* (ADR 0146),
//! written by a node that brings another person's record across. [`origin`] then gives that
//! person as the author to judge the record as, with the original time.
//!
//! The health zome checks each proof when it is written ([`sound`]), and every zome refuses a
//! record that isn't what the proof before it says ([`refused`]). So [`origin`] compares nothing,
//! and reading a moved record costs what reading any other does (ADR 0188).

use std::rc::Rc;

use hdi::prelude::*;
use holochain_serialized_bytes::decode;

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
    /// The start of the chain the old action is on, when it was written by a device with a pass
    /// (ADR 0175): who that device acts for.
    #[serde(default)]
    pub start: Option<Start>,
}

/// The signed beginning of a device's chain (its `AgentValidationPkg`), which holds its pass.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq, Eq)]
pub struct Start {
    pub action: Action,
    pub signature: Signature,
}

impl MigratedFrom {
    /// Whose record it is: the person its device acted for, else the key itself.
    #[must_use]
    pub fn person(&self) -> AgentPubKey {
        let device = self.action.author();
        self.start
            .as_ref()
            .and_then(|start| pass_proof::person_in(&start.action, device))
            .unwrap_or_else(|| device.clone())
    }

    /// The pass the old record cites.
    #[must_use]
    pub fn cited(&self) -> Option<ActionHash> {
        if let ActionData::CreateLink(link) = &self.action.data {
            return pass_proof::split_tag(&link.tag.0).1;
        }
        pass_proof::cited_in_entry(self.entry.as_ref()?)
    }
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
    /// It came from an earlier network, where the rules judged it. What it answers may have stayed.
    pub moved: bool,
}

/// The original's author and time if the record carries a proof, else its own.
pub fn origin(header: &Header<'_>, content: &Content<'_>) -> ExternResult<Origin> {
    origin_by(header, content, MUST)
}

/// What the action before a record can say about it.
#[derive(Clone, Debug)]
pub enum Before {
    /// The record is a migrated one: here is its original. Shared, as readers ask more than once
    /// and it holds a whole entry.
    Migrated(Rc<MigratedFrom>),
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
        .map(|proof| Before::Migrated(Rc::new(proof)))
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
        moved: false,
    };
    let Some(prev) = header.prev_action else {
        return Ok(own);
    };
    let acting = match (find.before)(prev)? {
        Some(Before::Migrated(proof)) => {
            return Ok(Origin {
                author: proof.person(),
                time: proof.action.timestamp(),
                carried: proof.action.author() != header.author,
                moved: true,
            });
        }
        Some(Before::Acting(pass)) => Some(pass),
        None => None,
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

/// The `MigratedFrom` in `record`, if that's what it is: the health zome's own entry, which it has
/// checked. The same bytes in another zome's entry prove nothing.
#[must_use]
pub fn proof_in(record: &Record) -> Option<MigratedFrom> {
    let proof: MigratedFrom = decode(entry_of_health(record, ENTRY_INDEX)?).ok()?;
    (proof.magic == MAGIC).then_some(proof)
}

/// The bytes of `record`'s entry when it creates the health zome's entry type `index`. That zome
/// comes first in every DNA (`dna.yaml`; `health` checks the numbers).
fn entry_of_health(record: &Record, index: u8) -> Option<&Vec<u8>> {
    let ActionData::Create(create) = &record.action().data else {
        return None;
    };
    let EntryType::App(def) = &create.entry_type else {
        return None;
    };
    if (def.zome_index.0, def.entry_index.0) != (0, index) {
        return None;
    }
    match record.entry().as_option() {
        Some(Entry::App(bytes)) => Some(bytes.bytes()),
        _ => None,
    }
}

/// `MigratedFrom` is the health zome's second entry type.
pub const ENTRY_INDEX: u8 = 1;
/// Its fourth.
pub const MOVES_INDEX: u8 = 3;

mod chain;
mod held;
mod moves;
mod refuse;
mod sound;
pub use chain::{
    action_author, action_origin, action_origin_by, action_time, activity_times, author_of,
    removes_own_entry, removes_own_link,
};
pub use held::{
    app_origin, entry_origin, entry_time, link_origin, link_time, record_author, record_origin,
    record_origin_by, record_time, removal_origin,
};
pub use moves::{moved_copy, moves_in, Find, Moves, Stop, MOVES_MAGIC};
pub use refuse::{refused, Elsewhere};
pub use sound::{begins_here, sound};
