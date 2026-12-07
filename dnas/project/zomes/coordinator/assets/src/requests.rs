//! Requests for assets in a space (ADR 0136): each half with its vote, whether it won (the
//! first to pass among requests for the same asset whose dates overlap), and its hand-over:
//! who signed sent and received, and whether the hand-over votes passed.

use hdk::prelude::*;
use project_integrity::{AssetMotion, AssetRequest, HandOver, HandOverSide, LinkTypes};
use sp_asset::request::overlaps;
use sp_governance::Verdict;

use crate::decisions::{self, Decision};
use crate::loans;

#[derive(Serialize, Deserialize, Debug)]
pub struct RequestView {
    pub id: ActionHash,
    pub request: AssetRequest,
    /// `open`, `passed` or `rejected`.
    pub status: String,
    pub closed_at: Option<Timestamp>,
    /// Passed first among overlapping requests for the same asset here.
    pub won: bool,
    pub sent: Option<ActionHash>,
    pub received: Option<ActionHash>,
    /// A hand-over vote here passed.
    pub handed_over: bool,
    /// Who asked: the custodian (ADR 0138).
    pub author: AgentPubKey,
    /// The manager's "received back" hand-over, once signed.
    pub returned: Option<ActionHash>,
    /// A passed lend's `booked`, `out`, `overdue`, `returned` or `written_off`.
    pub state: Option<String>,
    pub days_overdue: i64,
    /// While open: overdue loans of the custodian or the space it is for, which lenders see as
    /// a flag while they vote (it never blocks).
    pub flags: u32,
}

fn span(r: &AssetRequest) -> (i64, i64) {
    let from = r.from.as_micros();
    (from, r.until.map_or(i64::MAX, |u| u.as_micros()))
}

/// An earlier passed request for the same asset and overlapping dates wins over this one.
fn beaten(requests: &[(&Decision, &AssetRequest)], d: &Decision, r: &AssetRequest) -> bool {
    requests.iter().any(|(o, other)| {
        o.id != d.id
            && o.status == Verdict::Passed
            && other.asset == r.asset
            && overlaps(span(other), span(r))
            && (o.closed_at, &o.id) < (d.closed_at, &d.id)
    })
}

fn status_name(v: Verdict) -> &'static str {
    match v {
        Verdict::Passed => "passed",
        Verdict::Rejected => "rejected",
        Verdict::Open => "open",
    }
}

pub fn list() -> ExternResult<Vec<RequestView>> {
    let here = decisions::of(&space_scope::current()?)?;
    let requests: Vec<(&Decision, &AssetRequest)> = here
        .iter()
        .filter_map(|d| match d.motion() {
            Some(AssetMotion::Request(r)) => Some((d, r)),
            _ => None,
        })
        .collect();
    let mut out = Vec::new();
    for (d, r) in &requests {
        let won = d.status == Verdict::Passed && !beaten(&requests, d, r);
        // Each side signs against its own half; the manager's half names the other as `source`.
        let mut signed = hand_overs(&d.id)?;
        if let Some(source) = &r.source {
            signed.extend(hand_overs(source)?);
        }
        let side = |s: HandOverSide| {
            signed
                .iter()
                .find(|(_, h)| h.side == s)
                .map(|(id, _)| id.clone())
        };
        let (sent, received) = (side(HandOverSide::Sent), side(HandOverSide::Received));
        let returned = side(HandOverSide::Returned);
        let (state, days_overdue) = loans::state_of(&d.id, r, d.status, &here)?;
        let flags = if d.status == Verdict::Open {
            loans::flag_count(&d.author, r.for_space.as_ref().map(|f| f.seed.as_str()))?
        } else {
            0
        };
        let handed_over = here.iter().any(|v| {
            v.status == Verdict::Passed
                && matches!(v.motion(), Some(AssetMotion::HandOver { hand_over })
                    if Some(hand_over) == sent.as_ref() || Some(hand_over) == received.as_ref())
        });
        out.push(RequestView {
            id: d.id.clone(),
            request: (*r).clone(),
            status: status_name(d.status).into(),
            closed_at: d.closed_at,
            won,
            sent,
            received,
            handed_over,
            author: d.author.clone(),
            returned,
            state,
            days_overdue,
            flags,
        });
    }
    Ok(out)
}

pub(crate) fn hand_overs(request: &ActionHash) -> ExternResult<Vec<(ActionHash, HandOver)>> {
    let links = get_links(
        LinkQuery::try_new(request.clone(), LinkTypes::AssetHistory)?,
        GetStrategy::Network,
    )?;
    let mut out = Vec::new();
    for l in links {
        let Some(hash) = l.target.into_action_hash() else {
            continue;
        };
        let Some(record) = get(hash.clone(), GetOptions::network())? else {
            continue;
        };
        if let Ok(Some(h)) = record.entry().to_app_option::<HandOver>() {
            if &h.request == request {
                out.push((hash, h));
            }
        }
    }
    Ok(out)
}
