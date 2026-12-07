//! Requests for assets in a space (ADR 0136): each half with its vote, whether it won (the
//! first to pass among requests for the same asset whose dates overlap), and its hand-over:
//! who signed sent and received, and whether the hand-over votes passed.

use hdk::prelude::*;
use project_integrity::{AssetMotion, AssetRequest, HandOver, HandOverSide, LinkTypes};
use sp_asset::request::overlaps;
use sp_governance::Verdict;

use crate::decisions::{self, Decision};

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
}

fn span(r: &AssetRequest) -> (i64, i64) {
    let from = r.from.as_micros();
    (from, r.until.map_or(i64::MAX, |u| u.as_micros()))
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
        let passed = d.status == Verdict::Passed;
        let beaten = requests.iter().any(|(o, other)| {
            o.id != d.id
                && o.status == Verdict::Passed
                && other.asset == r.asset
                && overlaps(span(other), span(r))
                && (o.closed_at, &o.id) < (d.closed_at, &d.id)
        });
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
        let handed_over = here.iter().any(|v| {
            v.status == Verdict::Passed
                && matches!(v.motion(), Some(AssetMotion::HandOver { hand_over })
                    if Some(hand_over) == sent.as_ref() || Some(hand_over) == received.as_ref())
        });
        out.push(RequestView {
            id: d.id.clone(),
            request: (*r).clone(),
            status: match d.status {
                Verdict::Passed => "passed",
                Verdict::Rejected => "rejected",
                Verdict::Open => "open",
            }
            .into(),
            closed_at: d.closed_at,
            won: passed && !beaten,
            sent,
            received,
            handed_over,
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
