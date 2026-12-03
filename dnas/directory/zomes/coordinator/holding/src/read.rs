//! Replaying a body: its purchaser chain and its Support/Oppose marks (ADR 0136).

use std::collections::BTreeMap;

use hdk::prelude::*;
use holding_integrity::{HoldingBody, LinkTypes, Purchasers, BODIES_PATH, OPPOSE, SUPPORT};
use sp_asset::holding::{application, standing, Standing};
use sp_governance::quorum::required_votes;

use crate::guest_error;

#[derive(Serialize, Deserialize, Debug, Clone, Copy, PartialEq, Eq)]
pub enum Mark {
    Support,
    Oppose,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct BodyView {
    pub id: ActionHash,
    pub body: HoldingBody,
    pub applied_at: Timestamp,
    /// When the application vote closes.
    pub closes_at: Timestamp,
    pub founder: AgentPubKey,
    pub purchasers: Vec<AgentPubKey>,
    /// "pending", "refused", "approved" or "frozen".
    pub standing: String,
    pub support: u32,
    pub oppose: u32,
    pub my_mark: Option<Mark>,
}

/// The purchaser list now and the change it comes from (`None`: the body itself).
pub struct Tip {
    pub at: Option<ActionHash>,
    pub founder: AgentPubKey,
    pub purchasers: Vec<AgentPubKey>,
}

pub fn all() -> ExternResult<Vec<BodyView>> {
    let path = Path::from(BODIES_PATH).path_entry_hash()?;
    let mut out = Vec::new();
    for link in get_links(
        LinkQuery::try_new(path, LinkTypes::Bodies)?,
        GetStrategy::Network,
    )? {
        if let Some(hash) = link.target.into_action_hash() {
            out.extend(one(&hash)?);
        }
    }
    out.sort_by_key(|b| std::cmp::Reverse(b.applied_at));
    Ok(out)
}

pub fn one(id: &ActionHash) -> ExternResult<Option<BodyView>> {
    let Some((body, _, applied_at)) = body(id)? else {
        return Ok(None);
    };
    let tip = purchasers(id)?;
    let now = sys_time()?;
    let closes = applied_at.as_micros() + sp_asset::holding::APPLICATION_MICROS;
    let links = get_links(
        LinkQuery::try_new(id.clone(), LinkTypes::BodyMarks)?,
        GetStrategy::Network,
    )?;
    let (s_close, o_close, _) = tally(&links, closes)?;
    let (support, oppose, marks) = tally(&links, now.as_micros())?;
    let quorum = required_votes(weekly_active(Timestamp::from_micros(
        closes.min(now.as_micros()),
    ))?);
    let applied = application(
        applied_at.as_micros(),
        now.as_micros(),
        s_close,
        o_close,
        quorum,
    );
    let me = agent_info()?.agent_initial_pubkey;
    let label = match standing(applied, support, oppose) {
        Standing::Pending => "pending",
        Standing::Refused => "refused",
        Standing::Approved => "approved",
        Standing::Frozen => "frozen",
    };
    Ok(Some(BodyView {
        id: id.clone(),
        body,
        applied_at,
        closes_at: Timestamp::from_micros(closes),
        founder: tip.founder,
        purchasers: tip.purchasers,
        standing: label.into(),
        support,
        oppose,
        my_mark: marks.get(&me).copied(),
    }))
}

fn body(id: &ActionHash) -> ExternResult<Option<(HoldingBody, AgentPubKey, Timestamp)>> {
    let Some(record) = get(id.clone(), GetOptions::network())? else {
        return Ok(None);
    };
    let body: Option<HoldingBody> = record
        .entry()
        .to_app_option()
        .map_err(|e| guest_error(e.to_string()))?;
    let action = record.action();
    Ok(body.map(|b| (b, action.author().clone(), action.timestamp())))
}

/// Each marker's latest mark at or before `at`, counting only people whose votes counted then.
fn tally(links: &[Link], at: i64) -> ExternResult<(u32, u32, BTreeMap<AgentPubKey, Mark>)> {
    let mut latest: BTreeMap<AgentPubKey, (i64, Option<Mark>)> = BTreeMap::new();
    for l in links.iter().filter(|l| l.timestamp.as_micros() <= at) {
        if l.target.clone().into_agent_pub_key().as_ref() != Some(&l.author) {
            continue;
        }
        let mark = match l.tag.0.first() {
            Some(&SUPPORT) => Some(Mark::Support),
            Some(&OPPOSE) => Some(Mark::Oppose),
            _ => None,
        };
        let t = l.timestamp.as_micros();
        if latest.get(&l.author).is_none_or(|(prev, _)| *prev < t)
            && counts(&l.author, l.timestamp)?
        {
            latest.insert(l.author.clone(), (t, mark));
        }
    }
    let marks: BTreeMap<_, _> = latest
        .into_iter()
        .filter_map(|(k, (_, m))| m.map(|m| (k, m)))
        .collect();
    let support = marks.values().filter(|m| **m == Mark::Support).count();
    let oppose = marks.len() - support;
    let n = |c: usize| u32::try_from(c).unwrap_or(u32::MAX);
    Ok((n(support), n(oppose), marks))
}

/// Follow the purchaser chain from the body: at each step the earliest change citing the last.
pub fn purchasers(id: &ActionHash) -> ExternResult<Tip> {
    let Some((_, founder, _)) = body(id)? else {
        return Err(guest_error("no such holding body"));
    };
    let links = get_links(
        LinkQuery::try_new(id.clone(), LinkTypes::BodyPurchasers)?,
        GetStrategy::Network,
    )?;
    let mut changes: Vec<(Timestamp, ActionHash, Purchasers)> = Vec::new();
    for l in links {
        let Some(hash) = l.target.into_action_hash() else {
            continue;
        };
        let Some(record) = get(hash.clone(), GetOptions::network())? else {
            continue;
        };
        if let Ok(Some(p)) = record.entry().to_app_option::<Purchasers>() {
            changes.push((record.action().timestamp(), hash, p));
        }
    }
    changes.sort_by_key(|(t, _, _)| *t);
    let mut tip = Tip {
        at: None,
        purchasers: vec![founder.clone()],
        founder,
    };
    while let Some((_, hash, p)) = changes.iter().find(|(_, _, p)| p.prev == tip.at) {
        tip = Tip {
            at: Some(hash.clone()),
            founder: p.founder.clone(),
            purchasers: p.purchasers.clone(),
        };
    }
    Ok(tip)
}

#[derive(Serialize, Debug)]
struct StandingAt {
    agent: AgentPubKey,
    at: Timestamp,
}

fn counts(agent: &AgentPubKey, at: Timestamp) -> ExternResult<bool> {
    let q = StandingAt {
        agent: agent.clone(),
        at,
    };
    decode(call(
        CallTargetCell::Local,
        ZomeName::from("identity"),
        "full_standing_before".into(),
        None,
        q,
    )?)
}

#[derive(Deserialize, Debug)]
struct WeeklyActive {
    count: u32,
}

fn weekly_active(at: Timestamp) -> ExternResult<u32> {
    let r = call(
        CallTargetCell::Local,
        ZomeName::from("identity"),
        "weekly_active".into(),
        None,
        Some(at),
    )?;
    decode::<WeeklyActive>(r).map(|w| w.count)
}

fn decode<T: serde::de::DeserializeOwned + std::fmt::Debug>(
    r: ZomeCallResponse,
) -> ExternResult<T> {
    match r {
        ZomeCallResponse::Ok(io) => io.decode().map_err(|e| guest_error(e.to_string())),
        other => Err(guest_error(format!("identity: {other:?}"))),
    }
}
