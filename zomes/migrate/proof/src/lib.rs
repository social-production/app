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

/// The time to judge a record at: its original's if it carries a fitting proof, else its own.
pub fn time(header: &Header<'_>, content: &Content<'_>) -> ExternResult<Timestamp> {
    let Some(prev) = header.prev_action else {
        return Ok(header.timestamp);
    };
    let Some(proof) = proof_at(prev)? else {
        return Ok(header.timestamp);
    };
    Ok(if fits(&proof, header, content)? {
        proof.action.timestamp()
    } else {
        header.timestamp
    })
}

/// The time of a fetched record (its entry or tag is in it).
pub fn record_time(record: &Record) -> ExternResult<Timestamp> {
    let action = record.action();
    let Some(header) = Header::of(action) else {
        return Ok(action.timestamp());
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
    time(&header, &content)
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

/// The time of a link a validator holds.
pub fn link_time(action: &TypedAction<CreateLinkData>) -> ExternResult<Timestamp> {
    time(
        &Header::typed(action, Kind::CreateLink),
        &Content::Tag(&action.tag.0),
    )
}

/// A `MigratedFrom` at `hash`, if that's what the record there is.
pub fn proof_at(hash: &ActionHash) -> ExternResult<Option<MigratedFrom>> {
    let record = must_get_valid_record(hash.clone())?;
    if !matches!(record.action().data, ActionData::Create(_)) {
        return Ok(None);
    }
    let Some(Entry::App(bytes)) = record.entry().as_option() else {
        return Ok(None);
    };
    let Ok(proof) = decode::<_, MigratedFrom>(bytes.bytes()) else {
        return Ok(None);
    };
    Ok(
        (proof.magic == MAGIC && record.action().author() == proof.action.author())
            .then_some(proof),
    )
}

/// Whether the proof is sound by itself: signed by its author, entry matching its hash.
pub fn sound(proof: &MigratedFrom) -> ExternResult<bool> {
    if proof.magic != MAGIC
        || !verify_signature(
            proof.action.author().clone(),
            proof.signature.clone(),
            proof.action.clone(),
        )?
    {
        return Ok(false);
    }
    Ok(match (proof.action.entry_hash(), &proof.entry) {
        (Some(hash), Some(bytes)) => hash_entry(app_entry(bytes.clone()))? == *hash,
        (None, None) => true,
        _ => false,
    })
}

fn fits(proof: &MigratedFrom, header: &Header<'_>, content: &Content<'_>) -> ExternResult<bool> {
    let old = &proof.action;
    if old.author() != header.author
        || Kind::of(old) != Some(header.kind)
        || old.timestamp() > header.timestamp
    {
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

fn app_entry(bytes: Vec<u8>) -> Entry {
    Entry::App(AppEntryBytes(SerializedBytes::from(UnsafeBytes::from(
        bytes,
    ))))
}

/// `MigratedFrom` is the health zome's second entry type.
pub const ENTRY_INDEX: u8 = 1;

/// Each action of an agent-activity list (oldest first) with the time to judge it at, leaving
/// out the migration proofs themselves. Only an action right after a proof is fetched again.
pub fn activity_times(activity: &[AgentActivity]) -> ExternResult<Vec<(Action, Timestamp)>> {
    let health = dna_info()?
        .zome_names
        .iter()
        .position(|z| z.0 == "health")
        .and_then(|i| u8::try_from(i).ok());
    let is_proof = |a: &Action| match &a.data {
        ActionData::Create(c) => matches!(&c.entry_type, EntryType::App(d)
            if Some(d.zome_index.0) == health && d.entry_index.0 == ENTRY_INDEX),
        _ => false,
    };
    let mut sorted: Vec<&SignedActionHashed> = activity.iter().map(|a| &a.action).collect();
    sorted.sort_by_key(|a| a.hashed.content.action_seq());
    let mut out = Vec::with_capacity(sorted.len());
    let mut after_proof = false;
    for signed in sorted {
        let action = &signed.hashed.content;
        if is_proof(action) {
            after_proof = true;
            continue;
        }
        let at = if after_proof {
            record_time(&must_get_valid_record(signed.as_hash().clone())?)?
        } else {
            action.timestamp()
        };
        after_proof = false;
        out.push((action.clone(), at));
    }
    Ok(out)
}

/// The time of a fetched action without its entry: a link (its tag is in the action) or a
/// delete. Creates and updates need their entry, so they keep their own time here.
pub fn action_time(action: &Action) -> ExternResult<Timestamp> {
    let Some(header) = Header::of(action) else {
        return Ok(action.timestamp());
    };
    match &action.data {
        ActionData::CreateLink(link) => time(&header, &Content::Tag(&link.tag.0)),
        ActionData::Delete(_) | ActionData::DeleteLink(_) => time(&header, &Content::Nothing),
        _ => Ok(action.timestamp()),
    }
}
