//! People as pages show them: their standing, and their profile with it.

use hdk::prelude::*;
use identity_integrity::{LinkTypes, Profile};
use sp_governance::standing::StandingLevel;

use crate::profile;
use crate::seats::all_founders;
use crate::standing::{grant_of, read_many, vouches_for, Reads};

/// A person's `get_profile` and `get_standing` in one answer.
#[derive(Serialize, Deserialize, Debug)]
pub struct PersonView {
    pub profile: Option<Profile>,
    pub standing: StandingView,
}

#[hdk_extern]
pub fn get_standing(agent: AgentPubKey) -> ExternResult<StandingView> {
    view(&agent, &all_founders()?)
}

/// The most people one `get_people` answers about: more are left out of the answer.
const MOST: usize = 50;

/// Many people in one call, in the order asked: a page of members used to take two calls each
/// (ADR 0173).
#[hdk_extern]
pub fn get_people(mut agents: Vec<AgentPubKey>) -> ExternResult<Vec<PersonView>> {
    agents.truncate(MOST);
    // Everyone's lists at once, then everyone's profiles: one person after another took five
    // trips each on a phone, and the page said "Unnamed" for that long (ADR 0193).
    let mut lists = Vec::with_capacity(agents.len() * 3);
    for agent in &agents {
        for list in [LinkTypes::AgentToGrants, LinkTypes::VoucheeToVouches] {
            lists.push(LinkQuery::try_new(agent.clone(), list)?);
        }
        lists.push(profile::list_of(agent)?);
    }
    migrate_origin::look_ahead(lists, false)?;
    let founders = all_founders()?;
    let profiles = profile::get_many(&agents)?;
    // Everyone's deactivation and bot review in one read.
    agents
        .iter()
        .zip(profiles)
        .zip(read_many(&agents)?)
        .map(|((agent, profile), reads)| {
            Ok(PersonView {
                profile,
                standing: view_from(agent, &founders, reads)?,
            })
        })
        .collect()
}

#[derive(Serialize, Deserialize, Debug)]
pub struct StandingView {
    /// Full (vouched, or a founder) or New is a label only; Paused means found to be a bot.
    pub level: StandingLevel,
    /// Whether this agent's votes count now: everyone's do unless paused (ADR 0118) or
    /// deactivated (ADR 0088).
    pub votes: bool,
    /// When the account was deactivated, if it was (ADR 0088).
    pub deactivated: Option<Timestamp>,
    pub founder: bool,
    pub grant: Option<ActionHash>,
    /// Distinct agents with a live vouch for this agent.
    pub vouchers: Vec<AgentPubKey>,
}

pub fn view(agent: &AgentPubKey, founders: &[AgentPubKey]) -> ExternResult<StandingView> {
    let reads = (
        crate::deactivation::since(agent)?,
        crate::bot_review::state(agent)?,
    );
    view_from(agent, founders, reads)
}

fn view_from(
    agent: &AgentPubKey,
    founders: &[AgentPubKey],
    (deactivated, review): Reads,
) -> ExternResult<StandingView> {
    let founder = founders.contains(agent);
    let grant = grant_of(agent)?;
    let now = sys_time()?.as_micros();
    let level = if review.is_some_and(|r| r.paused_at(now)) {
        StandingLevel::Paused
    } else if founder || grant.is_some() {
        StandingLevel::Full
    } else {
        StandingLevel::New
    };
    let vouchers = vouches_for(agent)?
        .into_iter()
        .map(|(_, voucher)| voucher)
        .collect();
    Ok(StandingView {
        level,
        votes: level != StandingLevel::Paused && deactivated.is_none(),
        deactivated,
        founder,
        grant,
        vouchers,
    })
}
