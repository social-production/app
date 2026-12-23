//! Agent-activity windows and fetched actions read at their original author and time.

use hdi::prelude::*;

use crate::{
    origin_by, record_origin, removal_origin, Content, Header, Kind, Lookup, Origin, ENTRY_INDEX,
    MUST,
};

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
            let origin = record_origin(&must_get_valid_record(signed.as_hash().clone())?)?;
            // A carried copy is someone else's record (ADR 0146): not this chain's own.
            if origin.carried {
                after_proof = false;
                continue;
            }
            origin.time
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
    Ok(action_origin(action)?.time)
}

/// The author of a fetched link or delete (see [`action_time`]). For an entry use [`author_of`]:
/// without the entry this is only the key that wrote it, not the person (ADR 0175).
pub fn action_author(action: &Action) -> ExternResult<AgentPubKey> {
    Ok(action_origin(action)?.author)
}

/// The author and time of a fetched action without its entry: a link or a delete. Creates and
/// updates need their entry, so they keep their own here.
pub fn action_origin(action: &Action) -> ExternResult<Origin> {
    action_origin_by(action, MUST)
}

/// [`action_origin`], finding the proof with `find` (see [`origin_by`]).
pub fn action_origin_by(action: &Action, find: Lookup<'_>) -> ExternResult<Origin> {
    let own = Origin {
        author: action.author().clone(),
        time: action.timestamp(),
        carried: false,
    };
    let Some(header) = Header::of(action) else {
        return Ok(own);
    };
    match &action.data {
        ActionData::CreateLink(link) => origin_by(&header, &Content::Tag(&link.tag.0), find),
        ActionData::Delete(_) | ActionData::DeleteLink(_) => {
            origin_by(&header, &Content::Nothing, find)
        }
        _ => Ok(own),
    }
}

/// The author of the record at `hash`, as the rules judge it (a carried copy is its
/// original author's, ADR 0146).
pub fn author_of(hash: &ActionHash) -> ExternResult<AgentPubKey> {
    Ok(record_origin(&must_get_valid_record(hash.clone())?)?.author)
}

/// Whether a delete is of the deleter's own entry: made by this same key, or by another of
/// their devices (ADR 0175). Carrying someone's copy here doesn't make it the carrier's.
pub fn removes_own_entry(action: &TypedAction<DeleteData>) -> ExternResult<bool> {
    let record = must_get_valid_record(action.deletes_address.clone())?;
    let writer = record.action().author() == action.author();
    removes_own(action, Kind::Delete, writer, &record_origin(&record)?)
}

/// [`removes_own_entry`], for a link.
pub fn removes_own_link(action: &TypedAction<DeleteLinkData>) -> ExternResult<bool> {
    let added = must_get_action(action.link_add_address.clone())?;
    let writer = added.action().author() == action.author();
    removes_own(
        action,
        Kind::DeleteLink,
        writer,
        &action_origin(added.action())?,
    )
}

fn removes_own<D>(
    action: &TypedAction<D>,
    kind: Kind,
    writer: bool,
    removed: &Origin,
) -> ExternResult<bool> {
    let by = removal_origin(action, kind)?;
    Ok(by.author == removed.author || (writer && !by.carried && !removed.carried))
}
