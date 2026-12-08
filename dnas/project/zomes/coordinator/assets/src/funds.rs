//! Reading funds back with where they stand (ADR 0136): a fund's stage and bar from its
//! payments and both spaces' decisions (`sp_asset::fund`), and what its holding body still owes.

use hdk::prelude::*;
use project_integrity::{AssetMotion, Fund, LinkTypes, Receipt};
use sp_asset::fund::{band, stage, Band, Facts, Stage};
use sp_asset::refund::owed;
use sp_governance::Verdict;

use crate::decisions::{self, sides, Decision};
use crate::read::{payments, records, PaymentView};

#[derive(Serialize, Deserialize, Debug)]
pub struct FundView {
    pub id: ActionHash,
    pub fund: Fund,
    pub author: AgentPubKey,
    pub created_at: Timestamp,
    /// The total after any passed resize.
    pub total: u64,
    pub raised: u64,
    pub donors: u32,
    /// `proposed`, `raising`, `buying`, `check_receipt`, `done`, `refunded` or `rejected`.
    pub stage: String,
    /// `low`, `mid`, `high` or `full`: the bar's colour.
    pub band: String,
    pub receipt: Option<ActionHash>,
    /// Who posted the receipt: the purchaser who bought it, counted on the body's page.
    #[serde(default)]
    pub receipt_by: Option<AgentPubKey>,
    /// Refunds the holding body still owes: everyone when the fund failed, the newest donors
    /// when a lower price left more raised than needed.
    pub owed: Vec<Owed>,
    /// The newest passed surplus decision: `refund` (the newest donors) or `move` (to
    /// `surplus_to`).
    pub surplus: Option<String>,
    pub surplus_to: Option<ActionHash>,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct Owed {
    pub donation: ActionHash,
    pub amount: u64,
}

pub fn funds() -> ExternResult<Vec<FundView>> {
    let now = sys_time()?.as_micros();
    let mut out = Vec::new();
    for (id, author, created_at, fund) in records::<Fund>(space_scope::base()?, LinkTypes::Funds)? {
        out.push(fund_view(id, author, created_at, fund, now)?);
    }
    out.reverse();
    Ok(out)
}

fn fund_view(
    id: ActionHash,
    author: AgentPubKey,
    created_at: Timestamp,
    fund: Fund,
    now: i64,
) -> ExternResult<FundView> {
    let both = deciders(&fund)?;
    let paid = payments(&id)?;
    let gross: u64 = paid
        .iter()
        .filter(|p| p.refund_of.is_none())
        .map(|p| p.amount)
        .sum();
    let back: u64 = paid
        .iter()
        .filter(|p| p.refund_of.is_some())
        .map(|p| p.amount)
        .sum();
    let donors =
        u32::try_from(paid.iter().filter(|p| p.refund_of.is_none()).count()).unwrap_or(u32::MAX);
    let total = resized(&both, &id).unwrap_or(fund.total);
    let (receipt, receipt_by, receipt_approved) = receipt_of(&id, &both)?;
    let facts = Facts {
        approved: sides(
            &both,
            |m| matches!(m, AssetMotion::Fund { fund, .. } if fund == &id),
        ),
        raised: gross.saturating_sub(back),
        total,
        deadline: fund.deadline.as_micros(),
        receipt_posted: receipt.is_some(),
        receipt_approved,
    };
    let at = stage(facts, now);
    let go = surplus(&both, &id);
    Ok(FundView {
        id,
        fund,
        author,
        created_at,
        total,
        raised: facts.raised,
        donors,
        stage: stage_id(at).into(),
        band: band_id(band(facts.raised, total)).into(),
        receipt,
        receipt_by,
        owed: owed_now(&paid, at, (facts.raised, total), go == Some(Go::Refund)),
        surplus: go.as_ref().map(|g| match g {
            Go::Refund => "refund".into(),
            Go::Move(_) => "move".into(),
        }),
        surplus_to: match go {
            Some(Go::Move(to)) => Some(to),
            _ => None,
        },
    })
}

/// The fund's latest receipt, who posted it, and whether both sides approved it.
fn receipt_of(
    id: &ActionHash,
    both: &[Vec<Decision>],
) -> ExternResult<(Option<ActionHash>, Option<AgentPubKey>, bool)> {
    let last = records::<Receipt>(id.clone(), LinkTypes::AssetHistory)?.pop();
    let receipt = last.as_ref().map(|r| r.0.clone());
    let approved = receipt.as_ref().is_some_and(|r| {
        sides(
            both,
            |m| matches!(m, AssetMotion::Receipt { receipt } if receipt == r),
        ) == Some(true)
    });
    Ok((receipt, last.map(|r| r.1), approved))
}

/// The decisions of the fund's space and, when another, its asset management project's.
fn deciders(fund: &Fund) -> ExternResult<Vec<Vec<Decision>>> {
    if fund.space == fund.manager {
        Ok(vec![decisions::of(&fund.space)?])
    } else {
        Ok(vec![
            decisions::of(&fund.space)?,
            decisions::of(&fund.manager)?,
        ])
    }
}

fn owed_now(paid: &[PaymentView], at: Stage, sums: (u64, u64), refund: bool) -> Vec<Owed> {
    let given: Vec<_> = paid
        .iter()
        .filter(|p| p.refund_of.is_none())
        .map(|p| (p.id.clone(), p.amount, p.at.as_micros()))
        .collect();
    let back: Vec<_> = paid
        .iter()
        .filter_map(|p| p.refund_of.clone().map(|of| (of, p.amount)))
        .collect();
    owed(&given, &back, at, sums, refund)
        .into_iter()
        .map(|(donation, amount)| Owed { donation, amount })
        .collect()
}

/// Where a surplus goes.
#[derive(PartialEq)]
enum Go {
    Refund,
    Move(ActionHash),
}

/// The newest passed surplus decision on `fund`, on any side.
fn surplus(sides: &[Vec<Decision>], fund: &ActionHash) -> Option<Go> {
    newest(sides, |m| match m {
        AssetMotion::Surplus { fund: f, to, .. } if f == fund => {
            Some(to.clone().map_or(Go::Refund, Go::Move))
        }
        _ => None,
    })
}

/// The newest passed decision on any side that `pick` reads a value from.
fn newest<T>(sides: &[Vec<Decision>], pick: impl Fn(&AssetMotion) -> Option<T>) -> Option<T> {
    sides
        .iter()
        .flatten()
        .filter(|d| d.status == Verdict::Passed)
        .filter_map(|d| d.motion().and_then(&pick).map(|v| (d.closed_at, v)))
        .max_by_key(|(at, _)| *at)
        .map(|(_, v)| v)
}

/// The newest passed resize of `fund` on any side.
fn resized(sides: &[Vec<Decision>], fund: &ActionHash) -> Option<u64> {
    newest(sides, |m| match m {
        AssetMotion::Resize { fund: f, total, .. } if f == fund => Some(*total),
        _ => None,
    })
}

fn stage_id(s: Stage) -> &'static str {
    match s {
        Stage::Proposed => "proposed",
        Stage::Raising => "raising",
        Stage::Buying => "buying",
        Stage::CheckReceipt => "check_receipt",
        Stage::Done => "done",
        Stage::Refunded => "refunded",
        Stage::Rejected => "rejected",
    }
}

fn band_id(b: Band) -> &'static str {
    match b {
        Band::Low => "low",
        Band::Mid => "mid",
        Band::High => "high",
        Band::Full => "full",
    }
}
