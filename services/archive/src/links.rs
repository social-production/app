//! Links between spaces, for the map's links overlay (ADR 0154). The archivist reads each
//! space's own records: its approved link halves (voted, ADR 0042), the asset requests it
//! passed as a manager for another space (lent, given or used up, produce), and its funds
//! that bought something for a holding body's management project. Nothing new is written:
//! the links are what those records already say, read the same way the feed's cards are.

use std::collections::{BTreeMap, BTreeSet};

use holo_hash::ActionHashB64;
use holochain_types::prelude::*;
use serde::Deserialize;

/// What a link can be (`CardLink::kind`).
pub(crate) const KINDS: [&str; 5] = ["voted", "lent", "used", "produce", "fund"];

/// One link as one space's records state it. `to` names the other space by listing id;
/// `to_seed` by network seed when only that is known (a request names the space it is for).
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct CardLink {
    pub to: Option<String>,
    pub to_seed: Option<String>,
    /// `voted`, `lent`, `used`, `produce` or `fund`.
    pub kind: &'static str,
    /// Something moved from this space to the other (automatic links); voted links have no way.
    pub out: bool,
    /// Still standing: a voted link not severed, a loan not yet back.
    pub active: bool,
    /// When it was made (microseconds).
    pub at: i64,
}

#[derive(Deserialize, Debug)]
pub struct Sides {
    pub halves: Vec<Half>,
}

#[derive(Deserialize, Debug)]
pub struct Half {
    pub id: ActionHash,
    pub created_at: Timestamp,
    pub request: HalfRequest,
    /// `Open`, `Approved` or `Rejected`.
    pub status: String,
}

#[derive(Deserialize, Debug)]
pub struct HalfRequest {
    pub other: Other,
    pub sever: Option<ActionHash>,
}

#[derive(Deserialize, Debug)]
pub struct Other {
    pub listing: ActionHash,
}

/// This space's voted links: its approved create halves, inactive once an approved sever
/// half cites them. The other space's half is checked when both are paired (`api::links`).
#[must_use]
pub fn voted(sides: &Sides) -> Vec<CardLink> {
    let approved = |h: &&Half| h.status == "Approved";
    let severed: BTreeSet<&ActionHash> = sides
        .halves
        .iter()
        .filter(approved)
        .filter_map(|h| h.request.sever.as_ref())
        .collect();
    sides
        .halves
        .iter()
        .filter(approved)
        .filter(|h| h.request.sever.is_none())
        .map(|h| CardLink {
            to: Some(ActionHashB64::from(h.request.other.listing.clone()).to_string()),
            to_seed: None,
            kind: "voted",
            out: false,
            active: !severed.contains(&h.id),
            at: h.created_at.as_micros(),
        })
        .collect()
}

#[derive(Deserialize, Debug)]
pub struct RequestView {
    pub request: AssetAsk,
    /// `open`, `passed` or `rejected`.
    pub status: String,
    /// A passed lend's `booked`, `out`, `overdue`, `returned` or `written_off`.
    pub state: Option<String>,
}

#[derive(Deserialize, Debug)]
pub struct AssetAsk {
    pub asset: ActionHash,
    pub use_up: bool,
    pub from: Timestamp,
    pub for_space: Option<BorrowFor>,
    /// Set on the manager's half that mirrors another space's request.
    pub source: Option<ActionHash>,
}

#[derive(Deserialize, Debug)]
pub struct BorrowFor {
    pub seed: String,
}

#[derive(Deserialize, Debug)]
pub struct AssetView {
    pub id: ActionHash,
    pub asset: AssetFacts,
}

#[derive(Deserialize, Debug)]
pub struct AssetFacts {
    pub category: String,
    #[serde(default)]
    pub name: String,
}

/// Food and produce given away is "produce delivered" (by its kind or its name: the gift form
/// has no food kind); any other use-up is "given or used up".
fn produce(category: &str) -> bool {
    let c = category.to_lowercase();
    [
        "food",
        "produce",
        "vegetable",
        "fruit",
        "seed",
        "meal",
        "pumpkin",
        "apple",
        "veg",
        "bread",
        "egg",
        "honey",
    ]
    .iter()
    .any(|w| c.contains(w))
}

/// The movements this space passed as a manager for other spaces.
#[must_use]
pub fn moved(requests: &[RequestView], assets: &[AssetView]) -> Vec<CardLink> {
    let category: BTreeMap<&ActionHash, String> = assets
        .iter()
        .map(|a| (&a.id, format!("{} {}", a.asset.category, a.asset.name)))
        .collect();
    requests
        .iter()
        .filter(|r| r.status == "passed" && r.request.source.is_some())
        .filter_map(|r| {
            let seed = r.request.for_space.as_ref()?.seed.clone();
            let cat = category.get(&r.request.asset).map_or("", String::as_str);
            let (kind, active) = if r.request.use_up {
                (if produce(cat) { "produce" } else { "used" }, true)
            } else {
                let state = r.state.as_deref().unwrap_or("booked");
                ("lent", matches!(state, "booked" | "out" | "overdue"))
            };
            Some(CardLink {
                to: None,
                to_seed: Some(seed),
                kind,
                out: true,
                active,
                at: r.request.from.as_micros(),
            })
        })
        .collect()
}

/// Fund stages after which the fund has bought (or is buying) its asset.
const BOUGHT: [&str; 3] = ["buying", "check_receipt", "done"];

/// This space's funds that bought for a holding body: a link to the body's management
/// project (`managers`: body id → that project's listing id), unless that is this space.
#[must_use]
pub fn funded(
    funds: &[(String, ActionHash, i64)],
    managers: &BTreeMap<ActionHash, String>,
    me: &str,
) -> Vec<CardLink> {
    funds
        .iter()
        .filter(|(stage, _, _)| BOUGHT.contains(&stage.as_str()))
        .filter_map(|(_, holder, at)| {
            let to = managers.get(holder)?;
            (to != me).then(|| CardLink {
                to: Some(to.clone()),
                to_seed: None,
                kind: "fund",
                out: true,
                active: true,
                at: *at,
            })
        })
        .collect()
}

#[cfg(test)]
#[path = "links_tests.rs"]
mod tests;
