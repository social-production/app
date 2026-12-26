//! Leaving out what a removed device wrote afterwards (ADR 0175), here or in an earlier network
//! (ADR 0188): a record someone carried is judged by where its original was.

use std::borrow::Cow;

use hdk::prelude::*;
use pass_proof::Cut;

use crate::{cuts_of, fetched, moved_from, start_seen, CUTS, PASSES};

/// What people removed, for everyone `records` are by, in one read.
pub fn look_for_cuts(records: &[Option<Record>]) {
    let mut people: Vec<AgentPubKey> = records
        .iter()
        .flatten()
        .filter_map(|r| match moved_from(r.action()) {
            Some(proof) => proof.start.is_some().then(|| proof.person()),
            None => person_citing(r),
        })
        .collect();
    people.sort();
    people.dedup();
    CUTS.with(|c| people.retain(|p| !c.borrow().contains_key(p)));
    if people.is_empty() {
        return;
    }
    // A failure hides nothing.
    let Ok(cuts) = cuts_of(people.clone()) else {
        return;
    };
    CUTS.with(|c| c.borrow_mut().extend(people.into_iter().zip(cuts)));
}

fn person_citing(record: &Record) -> Option<AgentPubKey> {
    let cited = pass_proof::cited_by(record)?;
    PASSES.with(|p| pass_proof::person_in(p.borrow().get(&cited)?, record.action().author()))
}

fn anyone_removed() -> bool {
    CUTS.with(|c| c.borrow().values().any(|cuts| !cuts.is_empty()))
}

/// Whether a device wrote `record` after its person removed it.
pub fn cut_off(record: &Record) -> bool {
    if !anyone_removed() {
        return false;
    }
    let gone = |action: &Action, start: &Action| {
        let person = pass_proof::person_in(start, action.author());
        CUTS.with(|c| {
            person
                .and_then(|p| Some(pass_proof::cut_off(action, start, c.borrow().get(&p)?)))
                .unwrap_or_default()
        })
    };
    if let Some(proof) = moved_from(record.action()) {
        let start = proof.start.as_ref();
        return start.is_some_and(|s| gone(&proof.action, &s.action));
    }
    pass_proof::cited_by(record)
        .and_then(|cited| PASSES.with(|p| p.borrow().get(&cited).cloned()))
        .is_some_and(|start| gone(record.action(), &start))
}

/// Whether each of these actions still counts: `false` for what a device wrote after its person
/// removed it (ADR 0175). For lists that come without their records (`get_links_details`).
pub fn counting(hashes: Vec<ActionHash>) -> ExternResult<Vec<bool>> {
    Ok(fetched(hashes)?
        .into_iter()
        .map(|r| r.is_none_or(|r| !cut_off(&r)))
        .collect())
}

/// Whether a delete on something of `person`'s still counts. It has nowhere to cite a pass, so it
/// is known by its device; ask [`counting`] about what it deletes first, which looks up the cuts.
#[must_use]
pub fn delete_counts(delete: &Action, person: &AgentPubKey) -> bool {
    let cuts: Vec<Cut> = CUTS.with(|c| c.borrow().get(person).cloned().unwrap_or_default());
    if cuts.is_empty() {
        return true;
    }
    if let Some(prev) = delete.prev_action() {
        crate::look_for_proofs(vec![prev.clone()]);
    }
    let moved = moved_from(delete);
    let (action, start) = match &moved {
        Some(proof) => (
            &proof.action,
            proof.start.as_ref().map(|s| Cow::Borrowed(&s.action)),
        ),
        None => (delete, start_seen(delete.author()).map(Cow::Owned)),
    };
    match start {
        Some(start) => !pass_proof::cut_off(action, &start, &cuts),
        // Its chain isn't known here: go by the time it says.
        None => cuts
            .iter()
            .filter(|cut| &cut.device == action.author())
            .all(|cut| action.timestamp() <= cut.at),
    }
}
