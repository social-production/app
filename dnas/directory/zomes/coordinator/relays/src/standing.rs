//! Replaying a relay's Support/Oppose marks, as for holding bodies (ADR 0136, 0150).

use std::collections::BTreeMap;

use hdk::prelude::*;
use relays_integrity::{LinkTypes, PushRelay, OPPOSE, RELAYS_PATH, SUPPORT};
use sp_asset::approval::{replay, Mark as Counted};
use sp_asset::holding::Standing;
use sp_governance::quorum::required_votes;

use crate::guest_error;

#[derive(Serialize, Deserialize, Debug)]
pub struct RelayView {
    pub id: ActionHash,
    /// The relay node's agent: devices register with it and senders signal it.
    pub agent: AgentPubKey,
    pub relay: PushRelay,
    pub applied_at: Timestamp,
    /// "pending", "approved", "grace" (short of approval until `grace_ends`) or "frozen".
    pub standing: String,
    pub grace_ends: Option<Timestamp>,
    pub support: u32,
    pub oppose: u32,
    /// "support" or "oppose", the caller's own newest mark.
    pub my_mark: Option<String>,
    /// The seed's founding key: the first relay, approved from the start.
    pub founding: bool,
}

pub fn all() -> ExternResult<Vec<RelayView>> {
    let path = Path::from(RELAYS_PATH).path_entry_hash()?;
    let founding = founding_key()?;
    let mut out: Vec<RelayView> = Vec::new();
    for link in migrate_origin::get_links(
        LinkQuery::try_new(path, LinkTypes::Relays)?,
        GetStrategy::Network,
    )? {
        if let Some(hash) = link.target.into_action_hash() {
            out.extend(one(&hash, founding.as_ref())?);
        }
    }
    // One application per relay counts: its newest.
    out.sort_by_key(|r| std::cmp::Reverse(r.applied_at));
    let mut seen: Vec<AgentPubKey> = Vec::new();
    out.retain(|r| {
        let first = !seen.contains(&r.agent);
        seen.push(r.agent.clone());
        first
    });
    Ok(out)
}

fn one(id: &ActionHash, founding: Option<&AgentPubKey>) -> ExternResult<Option<RelayView>> {
    let Some(record) = get(id.clone(), GetOptions::network())? else {
        return Ok(None);
    };
    let Some(relay) = record
        .entry()
        .to_app_option::<PushRelay>()
        .map_err(|e| guest_error(e.to_string()))?
    else {
        return Ok(None);
    };
    let origin = migrate_origin::origin(&record);
    let links = migrate_origin::get_links(
        LinkQuery::try_new(id.clone(), LinkTypes::RelayMarks)?,
        GetStrategy::Network,
    )?;
    let marks = counted(&links)?;
    let now = sys_time()?.as_micros();
    let (standing, tally) = standing_of(&marks, origin.time.as_micros(), now)?;
    let is_founding = founding == Some(&origin.author);
    let (label, grace_ends) = match (is_founding, standing) {
        (true, _) | (_, Standing::Approved) => ("approved", None),
        (_, Standing::Pending) => ("pending", None),
        (_, Standing::Grace { ends }) => ("grace", Some(Timestamp::from_micros(ends))),
        (_, Standing::Frozen) => ("frozen", None),
    };
    let me = agent_info()?.agent_initial_pubkey;
    let my_mark = marks
        .iter()
        .filter(|m| m.who == me)
        .max_by_key(|m| m.at)
        .and_then(|m| m.support)
        .map(|s| if s { "support" } else { "oppose" }.to_string());
    Ok(Some(RelayView {
        id: id.clone(),
        agent: origin.author,
        relay,
        applied_at: origin.time,
        standing: label.into(),
        grace_ends,
        support: tally.support,
        oppose: tally.oppose,
        my_mark,
        founding: is_founding,
    }))
}

/// The relay's standing now: the quorum at a moment is `required_votes` of the weekly active
/// count then (as for holding bodies).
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

/// Every mark by its own marker, while their votes counted (ADR 0118).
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
    let votes: Vec<bool> = if queries.is_empty() {
        Vec::new()
    } else {
        identity("full_standing_before_many", queries)?
    };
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

#[derive(Serialize, Debug)]
struct StandingAt {
    agent: AgentPubKey,
    at: Timestamp,
}

fn weekly_active_many(ats: &[i64]) -> ExternResult<Vec<u32>> {
    if ats.is_empty() {
        return Ok(Vec::new());
    }
    let at: Vec<Timestamp> = ats.iter().map(|a| Timestamp::from_micros(*a)).collect();
    identity("weekly_active_many", at)
}

fn identity<I, T>(function: &str, input: I) -> ExternResult<T>
where
    I: serde::Serialize + std::fmt::Debug,
    T: serde::de::DeserializeOwned + std::fmt::Debug,
{
    match call(
        CallTargetCell::Local,
        ZomeName::from("identity"),
        function.into(),
        None,
        input,
    )? {
        ZomeCallResponse::Ok(io) => io.decode().map_err(|e| guest_error(e.to_string())),
        other => Err(guest_error(format!("identity: {other:?}"))),
    }
}

/// The DNA's founding key (the seed's archivist), read from the properties.
fn founding_key() -> ExternResult<Option<AgentPubKey>> {
    #[derive(Deserialize, Debug)]
    struct Props {
        #[serde(default)]
        founding_key: Option<String>,
    }
    let raw = dna_info()?.modifiers.properties;
    let props: Props = holochain_serialized_bytes::decode(raw.bytes())
        .map_err(|e| guest_error(format!("properties: {e}")))?;
    Ok(props
        .founding_key
        .and_then(|k| AgentPubKeyB64::from_b64_str(&k).ok())
        .map(AgentPubKey::from))
}
