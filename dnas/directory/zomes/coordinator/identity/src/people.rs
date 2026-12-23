//! People as pages show them: their standing, and their profile with it.

use hdk::prelude::*;
use identity_integrity::Profile;
use sp_governance::standing::StandingLevel;

use crate::seats::all_founders;
use crate::standing::{grant_of, read_many, vouches_for, Reads};
use crate::{guest_error, profile};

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

/// The most people one `get_people` answers about.
const MOST: usize = 50;

/// Many people in one call, in the order asked: a page of members used to take two calls each
/// (ADR 0172).
#[hdk_extern]
pub fn get_people(agents: Vec<AgentPubKey>) -> ExternResult<Vec<PersonView>> {
    if agents.len() > MOST {
        return Err(guest_error(format!(
            "Ask for at most {MOST} people at a time."
        )));
    }
    let founders = all_founders()?;
    // Everyone's deactivation and bot review in one read.
    agents
        .iter()
        .zip(read_many(&agents)?)
        .map(|(agent, reads)| {
            Ok(PersonView {
                profile: profile::get(agent)?,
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
