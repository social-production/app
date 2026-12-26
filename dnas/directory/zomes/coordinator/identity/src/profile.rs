use acting::{create_entry, create_link, query, update_entry};
use hdk::prelude::*;
use identity_integrity::{Avatar, EntryTypes, LinkTypes, Profile, UnitEntryTypes};

use crate::records::{action_targets, decode, latest, latest_many, links, own_latest};

const ALL_PEOPLE: &str = "all_people";

#[derive(Serialize, Deserialize, Debug)]
pub struct ProfileInput {
    pub name: String,
    pub bio: String,
    pub home_area: String,
    pub avatar: Option<Avatar>,
}

/// Create the caller's profile, or update it if one exists.
pub fn set(input: ProfileInput) -> ExternResult<ActionHash> {
    let me = acting::me()?;
    let profile = Profile {
        pass: None,
        name: input.name.trim().to_string(),
        bio: input.bio,
        home_area: input.home_area.trim().to_string(),
        avatar: input.avatar,
    };
    // A restored chain (ADR 0090) holds its first profile, so the network is asked only when
    // this chain has none. That read can time out on a desktop whose only peer is the seed
    // behind the relay (desktop smoke, 2026-11-13/14): a new person's first profile must not
    // wait on it, so an unanswered read counts as "no profile yet".
    let original = match own_original()? {
        Some(original) => Some(original),
        None => original_of(&me).unwrap_or(None),
    };
    if let Some(original) = original {
        return update_entry(original, EntryTypes::Profile(profile));
    }
    let hash = create_entry(EntryTypes::Profile(profile))?;
    create_link(me.clone(), hash.clone(), LinkTypes::AgentToProfile, ())?;
    let anchor = Path::from(ALL_PEOPLE).path_entry_hash()?;
    create_link(anchor, me, LinkTypes::AllPeople, ())?;
    Ok(hash)
}

pub fn get(agent: &AgentPubKey) -> ExternResult<Option<Profile>> {
    if agent == &acting::me()? {
        if let Some(record) = own_latest(UnitEntryTypes::Profile)? {
            return decode::<Profile>(&record);
        }
    }
    let Some(original) = original_of(agent)? else {
        return Ok(None);
    };
    match latest(original)? {
        Some(record) => decode::<Profile>(&record),
        None => Ok(None),
    }
}

/// [`get`] for many people, in the order asked.
pub fn get_many(agents: &[AgentPubKey]) -> ExternResult<Vec<Option<Profile>>> {
    let me = acting::me()?;
    let mut originals = Vec::with_capacity(agents.len());
    for agent in agents {
        originals.push(if *agent == me {
            None
        } else {
            original_of(agent)?
        });
    }
    let newest = latest_many(originals.iter().flatten().cloned().collect())?;
    let mut newest = newest.into_iter();
    agents
        .iter()
        .zip(originals)
        .map(|(agent, original)| {
            // The caller's own comes from their chain.
            if *agent == me {
                return get(agent);
            }
            let found = original.and_then(|_| newest.next().flatten());
            found.map_or(Ok(None), |record| decode::<Profile>(&record))
        })
        .collect()
}

/// Where a person's profiles hang.
pub fn list_of(agent: &AgentPubKey) -> ExternResult<LinkQuery> {
    LinkQuery::try_new(agent.clone(), LinkTypes::AgentToProfile)
}

/// Everyone who has written a profile, oldest first.
pub fn list_people() -> ExternResult<Vec<AgentPubKey>> {
    let anchor = Path::from(ALL_PEOPLE).path_entry_hash()?;
    let mut people = links(anchor, LinkTypes::AllPeople)?;
    people.sort_by_key(|l| l.timestamp);
    let mut seen = Vec::new();
    for agent in people
        .into_iter()
        .filter_map(|l| l.target.into_agent_pub_key())
    {
        if !seen.contains(&agent) {
            seen.push(agent);
        }
    }
    Ok(seen)
}

/// The first profile the agent created (later versions are updates of it).
fn original_of(agent: &AgentPubKey) -> ExternResult<Option<ActionHash>> {
    let mut found = links(agent.clone(), LinkTypes::AgentToProfile)?;
    found.sort_by_key(|l| l.timestamp);
    Ok(action_targets(found).into_iter().next())
}

/// The caller's first profile, straight from their own chain.
fn own_original() -> ExternResult<Option<ActionHash>> {
    let filter = ChainQueryFilter::new()
        .entry_type(EntryType::App(UnitEntryTypes::Profile.try_into()?))
        .action_type(ActionType::Create);
    Ok(query(filter)?.first().map(|r| r.action_address().clone()))
}
