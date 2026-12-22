use hdk::prelude::*;
use identity_integrity::{
    founder_agents, EntryTypes, Evidence, LinkTypes, StandingGrant, StandingProof, UnitEntryTypes,
    Vouch,
};

use crate::seats::{all_founders, own_seat};
use sp_governance::standing::{
    check_steady_activity, check_vouch_cap, StandingLevel, VOUCHES_FOR_FULL,
};

use crate::guest_error;
use crate::records::{action_targets, decode, links, live, own_latest};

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
    let founder = founders.contains(agent);
    let grant = grant_of(agent)?;
    let level = if crate::bot_review::paused_at(agent, sys_time()?.as_micros())? {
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
    let deactivated = crate::deactivation::since(agent)?;
    Ok(StandingView {
        level,
        votes: level != StandingLevel::Paused && deactivated.is_none(),
        deactivated,
        founder,
        grant,
        vouchers,
    })
}

/// Whether `agent`'s votes count at `at` (ADR 0118): everyone's do, from their first day,
/// unless a bot review had found the account to be a bot then (ADR 0074). Full and New are
/// only labels now (vouches), with no weight. Projects use this to filter voters when applying
/// outcomes (ADR 0033). An account deactivated by `at` has no vote (ADR 0088).
pub fn votes_at(agent: &AgentPubKey, at: Timestamp) -> ExternResult<bool> {
    if crate::deactivation::since(agent)?.is_some_and(|d| d <= at) {
        return Ok(false);
    }
    Ok(!crate::bot_review::paused_at(agent, at.as_micros())?)
}

/// `votes_at` for many (agent, moment) pairs, reading each agent's deactivation and bot review
/// once: a holding body's marks ask this for every marker (`holding::read`).
pub fn votes_at_many(queries: &[(AgentPubKey, Timestamp)]) -> ExternResult<Vec<bool>> {
    let agents: std::collections::BTreeSet<AgentPubKey> =
        queries.iter().map(|(a, _)| a.clone()).collect();
    let agents: Vec<AgentPubKey> = agents.into_iter().collect();
    let reads = read_many(&agents)?;
    let known: std::collections::BTreeMap<_, _> = agents.into_iter().zip(reads).collect();
    let mut out = Vec::with_capacity(queries.len());
    for (agent, at) in queries {
        let (gone, review) = &known[agent];
        out.push(
            !gone.is_some_and(|d| d <= *at)
                && !review.as_ref().is_some_and(|s| s.paused_at(at.as_micros())),
        );
    }
    Ok(out)
}

/// An agent's deactivation and bot review.
pub type Reads = (Option<Timestamp>, Option<sp_bot_review::State<AgentPubKey>>);

/// Each agent's deactivation and bot review. Nearly everyone has neither, and one host read
/// for all of them shows that; only the others are read one by one (ADR 0167).
pub fn read_many(agents: &[AgentPubKey]) -> ExternResult<Vec<Reads>> {
    let me = agent_info()?.agent_initial_pubkey;
    let mut queries = Vec::with_capacity(agents.len() * 2);
    for agent in agents {
        queries.push(LinkQuery::try_new(agent.clone(), LinkTypes::Deactivated)?);
        queries.push(LinkQuery::try_new(agent.clone(), LinkTypes::BotMarks)?);
    }
    let links = migrate_origin::get_links_many(queries, GetStrategy::default())?;
    agents
        .iter()
        .zip(links.chunks(2))
        .map(|(agent, found)| {
            // The caller's own deactivation is on its chain before the network has it.
            let gone = if found[0].is_empty() && *agent != me {
                None
            } else {
                crate::deactivation::since(agent)?
            };
            let review = if found[1].is_empty() {
                None
            } else {
                crate::bot_review::state(agent)?
            };
            Ok((gone, review))
        })
        .collect()
}

/// What `votes_at` reads about each agent: its deactivation and its bot-review pauses.
pub fn histories(agents: &[AgentPubKey]) -> ExternResult<Vec<crate::StandingHistory>> {
    Ok(read_many(agents)?
        .into_iter()
        .map(|(gone, review)| crate::StandingHistory {
            gone,
            paused: review.map(|s| s.paused).unwrap_or_default(),
        })
        .collect())
}

/// Since when `agent` has had Full standing (`i64::MIN` for founders). Only marking an account
/// as a possible bot needs it (ADR 0118): a brand-new account can't start a review.
pub fn full_since(agent: &AgentPubKey) -> ExternResult<Option<i64>> {
    if all_founders()?.contains(agent) {
        return Ok(Some(i64::MIN));
    }
    let Some(grant) = grant_of(agent)? else {
        return Ok(None);
    };
    Ok(get(grant, GetOptions::default())?.map(|r| migrate_origin::time(&r).as_micros()))
}

/// Delete the caller's vouches for `vouchee` (a bot mark replaces a vouch, as on web).
pub fn withdraw_my_vouch(vouchee: &AgentPubKey) -> ExternResult<()> {
    let me = agent_info()?.agent_initial_pubkey;
    for (hash, voucher) in vouches_for(vouchee)? {
        if voucher == me {
            delete_entry(hash)?;
        }
    }
    Ok(())
}

/// Vouch for `vouchee`. Fails early with a readable reason when validation would reject it.
pub fn vouch(vouchee: AgentPubKey) -> ExternResult<ActionHash> {
    let me = agent_info()?.agent_initial_pubkey;
    if vouchee == me {
        return Err(guest_error("You can't vouch for yourself."));
    }
    let voucher_standing =
        own_proof()?.ok_or_else(|| guest_error("Only full members can vouch."))?;
    if crate::bot_review::paused_at(&me, sys_time()?.as_micros())? {
        return Err(guest_error(
            "A community review found this account is a bot, so it is read-only.",
        ));
    }
    if crate::bot_review::vouch_banned(&own_vouchees()?)? {
        return Err(guest_error(
            "Someone you vouched for was found to be a bot, so you can't vouch for 30 days.",
        ));
    }
    if crate::bot_review::my_mark_is_live(&vouchee)? {
        crate::bot_review::set_mark(crate::bot_review::BotChoice {
            account: vouchee.clone(),
            bot: false,
        })?;
    }
    let earlier = own_entry_times(UnitEntryTypes::Vouch)?;
    check_vouch_cap(&earlier, sys_time()?.as_micros()).map_err(|e| guest_error(e.to_string()))?;

    let hash = create_entry(&EntryTypes::Vouch(Vouch {
        vouchee: vouchee.clone(),
        voucher_standing,
    }))?;
    create_link(vouchee, hash.clone(), LinkTypes::VoucheeToVouches, ())?;
    Ok(hash)
}

/// Claim Full standing from vouches received, else from steady activity.
pub fn claim() -> ExternResult<ActionHash> {
    let me = agent_info()?.agent_initial_pubkey;
    if grant_of(&me)?.is_some() {
        return Err(guest_error("You already have full standing."));
    }
    let vouches = vouches_for(&me)?;
    let evidence = if vouches.len() >= VOUCHES_FOR_FULL {
        Evidence::Vouches(
            vouches
                .into_iter()
                .take(VOUCHES_FOR_FULL)
                .map(|(h, _)| h)
                .collect(),
        )
    } else {
        let times = own_action_times()?;
        let start = times.iter().copied().min().unwrap_or_default();
        check_steady_activity(start, &times, sys_time()?.as_micros()).map_err(|e| {
            guest_error(format!(
                "Not yet: {e}. Or ask {VOUCHES_FOR_FULL} full members to vouch."
            ))
        })?;
        Evidence::SteadyActivity
    };
    let hash = create_entry(&EntryTypes::StandingGrant(StandingGrant { evidence }))?;
    create_link(me, hash.clone(), LinkTypes::AgentToGrants, ())?;
    Ok(hash)
}

/// How the caller proves Full standing, or `None` while it is New.
pub(crate) fn own_proof() -> ExternResult<Option<StandingProof>> {
    let me = agent_info()?.agent_initial_pubkey;
    if founder_agents()?.contains(&me) {
        return Ok(Some(StandingProof::Founder));
    }
    if let Some(seat) = own_seat()? {
        return Ok(Some(StandingProof::Seat(seat)));
    }
    Ok(grant_of(&me)?.map(StandingProof::Grant))
}

fn grant_of(agent: &AgentPubKey) -> ExternResult<Option<ActionHash>> {
    if agent == &agent_info()?.agent_initial_pubkey {
        if let Some(record) = own_latest(UnitEntryTypes::StandingGrant)? {
            return Ok(Some(record.action_address().clone()));
        }
    }
    for hash in action_targets(links(agent.clone(), LinkTypes::AgentToGrants)?) {
        if let Some(record) = live(hash.clone())? {
            if decode::<StandingGrant>(&record)?.is_some() {
                return Ok(Some(hash));
            }
        }
    }
    Ok(None)
}

/// (vouch action, voucher) for each live vouch, one per distinct voucher, oldest first.
fn vouches_for(agent: &AgentPubKey) -> ExternResult<Vec<(ActionHash, AgentPubKey)>> {
    let mut found = links(agent.clone(), LinkTypes::VoucheeToVouches)?;
    found.sort_by_key(|l| l.timestamp);
    let mut out: Vec<(ActionHash, AgentPubKey)> = Vec::new();
    for hash in action_targets(found) {
        let Some(record) = live(hash.clone())? else {
            continue;
        };
        let Some(v) = decode::<Vouch>(&record)? else {
            continue;
        };
        let voucher = migrate_origin::author(&record);
        if &v.vouchee == agent && !out.iter().any(|(_, a)| a == &voucher) {
            out.push((hash, voucher));
        }
    }
    Ok(out)
}

/// Everyone the caller has vouched for (own chain).
fn own_vouchees() -> ExternResult<Vec<AgentPubKey>> {
    let entry_type = EntryType::App(UnitEntryTypes::Vouch.try_into()?);
    let filter = ChainQueryFilter::new()
        .entry_type(entry_type)
        .include_entries(true);
    let mut out = Vec::new();
    for record in query(filter)? {
        if let Some(v) = decode::<Vouch>(&record)? {
            out.push(v.vouchee);
        }
    }
    Ok(out)
}

pub(crate) fn own_entry_times(unit: UnitEntryTypes) -> ExternResult<Vec<i64>> {
    let entry_type = EntryType::App(unit.try_into()?);
    let filter = ChainQueryFilter::new()
        .entry_type(entry_type)
        .action_type(ActionType::Create);
    Ok(query(filter)?
        .iter()
        .map(|r| migrate_origin::time(r).as_micros())
        .collect())
}

fn own_action_times() -> ExternResult<Vec<i64>> {
    Ok(query(ChainQueryFilter::new())?
        .iter()
        .map(|r| migrate_origin::time(r).as_micros())
        .collect())
}
