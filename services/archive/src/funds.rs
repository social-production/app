//! A feed card's fund line (ADR 0136): of a space's funds still under way, the one whose
//! deadline comes first, as item, raised, total, deadline and stage. Done, refunded and
//! rejected funds leave the card.

use holochain_types::prelude::*;
use serde::{Deserialize, Serialize};

/// Mirrors the assets zome's `FundView` (the fields the card needs).
#[derive(Debug, Deserialize)]
pub struct FundView {
    pub id: ActionHash,
    pub fund: FundRecord,
    pub total: u64,
    pub raised: u64,
    pub donors: u32,
    pub stage: String,
    pub band: String,
}

/// Mirrors `project_integrity::Fund` (the fields the card needs).
#[derive(Debug, Deserialize)]
pub struct FundRecord {
    pub title: String,
    /// The holding body that buys with it (ADR 0136).
    pub holder: ActionHash,
    pub currency: String,
    pub deadline: Timestamp,
}

/// The fund line a feed card shows.
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct FundCard {
    pub id: String,
    pub title: String,
    /// In the currency's smallest unit (cents).
    pub raised: u64,
    pub total: u64,
    pub currency: String,
    pub donors: u32,
    /// Microseconds since the epoch.
    pub deadline: i64,
    /// `proposed`, `raising`, `buying` or `check_receipt`.
    pub stage: String,
    /// `low`, `mid`, `high` or `full`: the bar's colour.
    pub band: String,
}

/// Stages a fund is still under way in.
const LIVE: [&str; 4] = ["proposed", "raising", "buying", "check_receipt"];

/// The fund the card shows, if any is under way.
pub fn fund_of(funds: &[FundView]) -> Option<FundCard> {
    let f = funds
        .iter()
        .filter(|f| LIVE.contains(&f.stage.as_str()))
        .min_by_key(|f| f.fund.deadline)?;
    Some(FundCard {
        id: holo_hash::ActionHashB64::from(f.id.clone()).to_string(),
        title: f.fund.title.clone(),
        raised: f.raised,
        total: f.total,
        currency: f.fund.currency.clone(),
        donors: f.donors,
        deadline: f.fund.deadline.as_micros(),
        stage: f.stage.clone(),
        band: f.band.clone(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn view(n: u8, stage: &str, deadline: i64) -> FundView {
        FundView {
            id: ActionHash::from_raw_36(vec![n; 36]),
            fund: FundRecord {
                title: format!("Item {n}"),
                holder: ActionHash::from_raw_36(vec![9; 36]),
                currency: "AUD".into(),
                deadline: Timestamp::from_micros(deadline),
            },
            total: 50_000,
            raised: 20_000,
            donors: 3,
            stage: stage.into(),
            band: "mid".into(),
        }
    }

    #[test]
    fn the_soonest_live_fund_is_shown() {
        let card = fund_of(&[
            view(1, "raising", 300),
            view(2, "done", 100),
            view(3, "buying", 200),
        ]);
        let card = card.expect("a live fund");
        assert_eq!((card.title.as_str(), card.deadline), ("Item 3", 200));
        assert_eq!(card.stage, "buying");
    }

    #[test]
    fn finished_funds_leave_the_card() {
        let done = vec![
            view(1, "done", 1),
            view(2, "refunded", 2),
            view(3, "rejected", 3),
        ];
        assert_eq!(fund_of(&done), None);
        assert_eq!(fund_of(&[]), None);
    }
}
