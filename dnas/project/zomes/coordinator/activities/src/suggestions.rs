//! Role suggestions per activity (web's role suggestion and its decline).

use std::collections::BTreeMap;

use acting::{create_entry, create_link};
use hdk::prelude::*;
use project_integrity::{EntryTypes, LinkTypes, RoleSuggestion, SuggestionDecline, UnitEntryTypes};

use crate::calls;
use crate::reads::{self, Found};
use crate::write::guest;

#[derive(Serialize, Deserialize, Debug)]
pub struct SuggestionView {
    pub id: ActionHash,
    pub person: AgentPubKey,
    pub by: AgentPubKey,
    pub at: Timestamp,
}

type PerRole<T> = BTreeMap<u8, T>;

/// The latest suggestion per role that its person hasn't declined, and every decline per role.
pub fn suggestions(
    activity: &ActionHash,
) -> ExternResult<(PerRole<SuggestionView>, PerRole<Vec<SuggestionView>>)> {
    let made: Vec<Found<RoleSuggestion>> = reads::linked::<RoleSuggestion>(
        activity.clone(),
        LinkTypes::ActivityToSuggestions,
        UnitEntryTypes::RoleSuggestion,
    )?
    .into_iter()
    .filter(|s| s.entry.activity == *activity)
    .collect();
    let declines = reads::linked::<SuggestionDecline>(
        activity.clone(),
        LinkTypes::ActivityToSuggestions,
        UnitEntryTypes::SuggestionDecline,
    )?;
    let mut declined: PerRole<Vec<SuggestionView>> = BTreeMap::new();
    for d in &declines {
        let Some(s) = made
            .iter()
            .find(|s| s.hash == d.entry.suggestion && s.entry.person == d.author)
        else {
            continue;
        };
        declined
            .entry(s.entry.role)
            .or_default()
            .push(SuggestionView {
                id: d.hash.clone(),
                person: d.author.clone(),
                by: s.author.clone(),
                at: d.at,
            });
    }
    let mut latest: PerRole<&Found<RoleSuggestion>> = BTreeMap::new();
    for s in &made {
        latest.insert(s.entry.role, s);
    }
    let standing = latest
        .into_iter()
        .filter(|(_, s)| {
            !declines
                .iter()
                .any(|d| d.entry.suggestion == s.hash && d.author == s.entry.person)
        })
        .map(|(role, s)| {
            (
                role,
                SuggestionView {
                    id: s.hash.clone(),
                    person: s.entry.person.clone(),
                    by: s.author.clone(),
                    at: s.at,
                },
            )
        })
        .collect();
    Ok((standing, declined))
}

#[derive(Serialize, Deserialize, Debug)]
pub struct SuggestInput {
    pub activity: ActionHash,
    pub role: u8,
    pub person: AgentPubKey,
}

pub fn suggest(input: SuggestInput) -> ExternResult<ActionHash> {
    let membership =
        calls::my_membership()?.ok_or_else(|| guest("Only project members can suggest a role"))?;
    if input.person == acting::me()? {
        return Err(guest("Suggest someone else for this role"));
    }
    let found = crate::write::activity(&input.activity)?;
    if usize::from(input.role) >= found.entry.roles.len() {
        return Err(guest("Role not found"));
    }
    suggest_as(&input.activity, input.role, input.person, membership)
}

pub fn suggest_as(
    activity: &ActionHash,
    role: u8,
    person: AgentPubKey,
    membership: ActionHash,
) -> ExternResult<ActionHash> {
    let hash = create_entry(EntryTypes::RoleSuggestion(RoleSuggestion {
        pass: None,
        activity: activity.clone(),
        role,
        person,
        membership,
    }))?;
    create_link(
        activity.clone(),
        hash.clone(),
        LinkTypes::ActivityToSuggestions,
        (),
    )?;
    Ok(hash)
}

/// The suggested person turns the suggestion down.
pub fn decline(suggestion: ActionHash) -> ExternResult<ActionHash> {
    let found = reads::found::<RoleSuggestion>(suggestion.clone())?
        .ok_or_else(|| guest("This suggestion hasn't reached your node yet."))?;
    if found.entry.person != acting::me()? {
        return Err(guest("Only the suggested user can decline"));
    }
    let hash = create_entry(EntryTypes::SuggestionDecline(SuggestionDecline {
        pass: None,
        suggestion,
    }))?;
    create_link(
        found.entry.activity,
        hash.clone(),
        LinkTypes::ActivityToSuggestions,
        (),
    )?;
    Ok(hash)
}
