//! Replaying a body: its purchaser chain and its Support/Oppose marks (ADR 0136).

use std::collections::BTreeMap;

use hdk::prelude::*;
use holding_integrity::{HoldingBody, LinkTypes, Purchasers, BODIES_PATH, OPPOSE, SUPPORT};
use sp_asset::approval::{replay, Mark as Counted};
use sp_asset::holding::Standing;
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
    pub founder: AgentPubKey,
    pub purchasers: Vec<AgentPubKey>,
    /// "pending", "approved", "grace" (short of approval until `grace_ends`) or "frozen".
    /// Approval is a standing vote, never closed (`sp_asset::approval`).
    pub standing: String,
    pub grace_ends: Option<Timestamp>,
    pub support: u32,
    pub oppose: u32,
    /// The marks it needs now (the quorum of this week's active people), so a reader sees
    /// "3 of 5 votes" beside the support share.
    pub quorum: u32,
    pub my_mark: Option<Mark>,
    /// The directory listing of its asset management project, once a purchaser opens it.
    pub project: Option<ActionHash>,
    /// How to pay it, only while it is approved or in grace (ADR 0139).
    pub pay: Option<String>,
    /// The insurance line now (LAUNCH A4), shown whatever its standing.
    pub insurance: Option<String>,
}

/// The purchaser list now and the change it comes from (`None`: the body itself).
pub struct Tip {
    pub at: Option<ActionHash>,
    pub founder: AgentPubKey,
    pub purchasers: Vec<AgentPubKey>,
    /// Everyone who has been a purchaser, so a project opened by one removed later stays.
    pub ever: Vec<AgentPubKey>,
    /// The payment details now (ADR 0139).
    pub pay: Option<String>,
    pub insurance: Option<String>,
}

pub fn all() -> ExternResult<Vec<BodyView>> {
    let path = Path::from(BODIES_PATH).path_entry_hash()?;
    let mut out = Vec::new();
    for link in migrate_origin::get_links(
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
    let Some((mut body, founder, applied_at)) = body(id)? else {
        return Ok(None);
    };
    let tip = tip_of(id, body.clone(), founder)?;
    // The record's first details may be stale; the purchaser chain carries the current ones.
    body.pay = None;
    body.insurance = None;
    let now = sys_time()?.as_micros();
    let links = migrate_origin::get_links(
        LinkQuery::try_new(id.clone(), LinkTypes::BodyMarks)?,
        GetStrategy::Network,
    )?;
    let marks = counted(&links)?;
    let (standing, tally) = standing_of(&marks, applied_at.as_micros(), now)?;
    let quorum = weekly_active_many(&[now])?
        .first()
        .copied()
        .map_or(0, required_votes);
    let me = agent_info()?.agent_initial_pubkey;
    let (label, grace_ends) = match standing {
        Standing::Pending => ("pending", None),
        Standing::Approved => ("approved", None),
        Standing::Grace { ends } => ("grace", Some(Timestamp::from_micros(ends))),
        Standing::Frozen => ("frozen", None),
    };
    let my_mark = marks
        .iter()
        .filter(|m| m.who == me)
        .max_by_key(|m| m.at)
        .and_then(|m| m.support)
        .map(|s| if s { Mark::Support } else { Mark::Oppose });
    let project = crate::project::of(id, &tip.ever)?;
    let pay = matches!(standing, Standing::Approved | Standing::Grace { .. })
        .then(|| tip.pay.clone())
        .flatten();
    Ok(Some(BodyView {
        id: id.clone(),
        body,
        applied_at,
        founder: tip.founder,
        purchasers: tip.purchasers,
        standing: label.into(),
        grace_ends,
        support: tally.support,
        oppose: tally.oppose,
        quorum,
        my_mark,
        project,
        pay,
        insurance: tip.insurance,
    }))
}

/// The body's standing now. The quorum at a moment is `required_votes` of the weekly active count
/// then. The replay asks at every mark and week boundary, which don't depend on the answers:
/// collect them with a dry run, then read every count at once.
fn standing_of(
    marks: &[Counted<AgentPubKey>],
    from: i64,
    now: i64,
) -> ExternResult<(Standing, sp_asset::approval::Tally)> {
    let mut moments = Vec::new();
    replay(marks, from, now, |at| {
        moments.push(at);
        0
    });
    moments.sort_unstable();
    moments.dedup();
    let counts = weekly_active_many(&moments)?;
    let quorum: BTreeMap<i64, u32> = moments
        .into_iter()
        .zip(counts.into_iter().map(required_votes))
        .collect();
    Ok(replay(marks, from, now, |at| {
        quorum.get(&at).copied().unwrap_or(u32::MAX)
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
    let origin = migrate_origin::origin(&record);
    Ok(body.map(|b| (b, origin.author, origin.time)))
}

/// Every mark on the body by its own marker, while their votes counted (not found to be a
/// bot then; ADR 0118).
fn counted(links: &[Link]) -> ExternResult<Vec<Counted<AgentPubKey>>> {
    let own: Vec<&Link> = links
        .iter()
        .filter(|l| l.target.clone().into_agent_pub_key().as_ref() == Some(&l.author))
        .collect();
    let queries: Vec<StandingAt> = own
        .iter()
        .map(|l| StandingAt {
            agent: l.author.clone(),
            at: l.timestamp,
        })
        .collect();
    let votes = counts_many(queries)?;
    Ok(own
        .into_iter()
        .zip(votes)
        .filter(|(_, v)| *v)
        .map(|(l, _)| Counted {
            who: l.author.clone(),
            at: l.timestamp.as_micros(),
            support: match l.tag.0.first() {
                Some(&SUPPORT) => Some(true),
                Some(&OPPOSE) => Some(false),
                _ => None,
            },
        })
        .collect())
}

/// Follow the purchaser chain from the body: at each step the earliest change citing the last.
pub fn purchasers(id: &ActionHash) -> ExternResult<Tip> {
    let Some((b, founder, _)) = body(id)? else {
        return Err(guest_error("no such holding body"));
    };
    tip_of(id, b, founder)
}

/// The purchaser chain's tip, from a body already read.
fn tip_of(id: &ActionHash, b: HoldingBody, founder: AgentPubKey) -> ExternResult<Tip> {
    let links = migrate_origin::get_links(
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
            changes.push((migrate_origin::time(&record), hash, p));
        }
    }
    changes.sort_by_key(|(t, _, _)| *t);
    let mut tip = Tip {
        at: None,
        purchasers: vec![founder.clone()],
        ever: vec![founder.clone()],
        founder,
        pay: b.pay,
        insurance: b.insurance,
    };
    while let Some((_, hash, p)) = changes.iter().find(|(_, _, p)| p.prev == tip.at) {
        let mut ever = std::mem::take(&mut tip.ever);
        ever.extend(
            p.purchasers
                .iter()
                .filter(|a| !ever.contains(a))
                .cloned()
                .collect::<Vec<_>>(),
        );
        tip = Tip {
            at: Some(hash.clone()),
            founder: p.founder.clone(),
            purchasers: p.purchasers.clone(),
            ever,
            pay: p.pay.clone(),
            insurance: p.insurance.clone(),
        };
    }
    Ok(tip)
}

#[derive(Serialize, Debug)]
struct StandingAt {
    agent: AgentPubKey,
    at: Timestamp,
}

/// Whether each marker's vote counted when they marked (not found to be a bot then; ADR 0118).
fn counts_many(queries: Vec<StandingAt>) -> ExternResult<Vec<bool>> {
    if queries.is_empty() {
        return Ok(Vec::new());
    }
    decode(call(
        CallTargetCell::Local,
        ZomeName::from("identity"),
        "full_standing_before_many".into(),
        None,
        queries,
    )?)
}

fn weekly_active_many(ats: &[i64]) -> ExternResult<Vec<u32>> {
    if ats.is_empty() {
        return Ok(Vec::new());
    }
    let r = call(
        CallTargetCell::Local,
        ZomeName::from("identity"),
        "weekly_active_many".into(),
        None,
        ats.iter()
            .map(|a| Timestamp::from_micros(*a))
            .collect::<Vec<_>>(),
    )?;
    decode(r)
}

fn decode<T: serde::de::DeserializeOwned + std::fmt::Debug>(
    r: ZomeCallResponse,
) -> ExternResult<T> {
    match r {
        ZomeCallResponse::Ok(io) => io.decode().map_err(|e| guest_error(e.to_string())),
        other => Err(guest_error(format!("identity: {other:?}"))),
    }
}
