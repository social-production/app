//! Reading assets and funds back with where they stand (ADR 0136): a fund's stage and bar from
//! its payments and both spaces' decisions (`sp_asset::fund`), an asset's from its manager's.

use hdk::prelude::*;
use project_integrity::{
    Asset, AssetMotion, AssetSource, Donation, Donor, Fund, LinkTypes, Receipt,
};
use sp_asset::fund::{band, stage, Band, Facts, Stage};
use sp_governance::Verdict;

use crate::decisions::{self, sides, Decision};

#[derive(Serialize, Deserialize, Debug)]
pub struct AssetView {
    pub id: ActionHash,
    pub asset: Asset,
    pub author: AgentPubKey,
    pub at: Timestamp,
    /// `awaiting` (not yet taken in), `held` or `written_off`.
    pub status: String,
    /// How many are lent out now.
    pub lent: u32,
    pub damage_reports: u32,
}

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
}

#[derive(Serialize, Deserialize, Debug)]
pub struct PaymentView {
    pub id: ActionHash,
    pub by: AgentPubKey,
    pub at: Timestamp,
    pub amount: u64,
    /// The donor when they chose to show their username.
    pub donor: Option<AgentPubKey>,
    pub reference: String,
    pub refund_of: Option<ActionHash>,
}

fn records<T: TryFrom<SerializedBytes, Error = SerializedBytesError>>(
    base: impl Into<AnyLinkableHash>,
    link_type: LinkTypes,
) -> ExternResult<Vec<(ActionHash, AgentPubKey, Timestamp, T)>> {
    let links = get_links(LinkQuery::try_new(base, link_type)?, GetStrategy::Network)?;
    let mut out = Vec::new();
    for l in links {
        let Some(hash) = l.target.into_action_hash() else {
            continue;
        };
        let Some(record) = get(hash.clone(), GetOptions::network())? else {
            continue;
        };
        if let Ok(Some(entry)) = record.entry().to_app_option::<T>() {
            let a = record.action();
            out.push((hash, a.author().clone(), a.timestamp(), entry));
        }
    }
    out.sort_by(|a, b| a.0.cmp(&b.0));
    out.dedup_by(|a, b| a.0 == b.0);
    out.sort_by_key(|r| r.2);
    Ok(out)
}

pub fn payments(fund: &ActionHash) -> ExternResult<Vec<PaymentView>> {
    Ok(records::<Donation>(fund.clone(), LinkTypes::AssetHistory)?
        .into_iter()
        .filter(|(_, _, _, d)| &d.fund == fund)
        .map(|(id, by, at, d)| PaymentView {
            id,
            by,
            at,
            amount: d.amount,
            donor: match d.donor {
                Donor::Named(k) => Some(k),
                Donor::Private(_) => None,
            },
            reference: d.reference,
            refund_of: d.refund_of,
        })
        .collect())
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
    let both = if fund.space == fund.manager {
        vec![decisions::of(&fund.space)?]
    } else {
        vec![decisions::of(&fund.space)?, decisions::of(&fund.manager)?]
    };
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
    let receipts = records::<Receipt>(id.clone(), LinkTypes::AssetHistory)?;
    let receipt = receipts.last().map(|r| r.0.clone());
    let receipt_approved = receipt.as_ref().is_some_and(|r| {
        sides(
            &both,
            |m| matches!(m, AssetMotion::Receipt { receipt } if receipt == r),
        ) == Some(true)
    });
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
    Ok(FundView {
        id,
        fund,
        author,
        created_at,
        total,
        raised: facts.raised,
        donors,
        stage: stage_id(stage(facts, now)).into(),
        band: band_id(band(facts.raised, total)).into(),
        receipt,
    })
}

/// The newest passed resize of `fund` on any side.
fn resized(sides: &[Vec<Decision>], fund: &ActionHash) -> Option<u64> {
    sides
        .iter()
        .flatten()
        .filter(|d| d.status == Verdict::Passed)
        .filter_map(|d| match d.motion() {
            Some(AssetMotion::Resize { fund: f, total, .. }) if f == fund => {
                Some((d.closed_at, *total))
            }
            _ => None,
        })
        .max_by_key(|(at, _)| *at)
        .map(|(_, total)| total)
}

pub fn inventory() -> ExternResult<Vec<AssetView>> {
    let space = space_scope::current()?;
    let here = decisions::of(&space)?;
    let now = sys_time()?;
    let passed = |f: &dyn Fn(&AssetMotion) -> bool| {
        here.iter()
            .filter(|d| d.status == Verdict::Passed)
            .filter(|d| d.motion().is_some_and(f))
            .count()
    };
    let mut out = Vec::new();
    for (id, author, at, asset) in records::<Asset>(space_scope::base()?, LinkTypes::Assets)? {
        let taken_in = match &asset.source {
            AssetSource::Bought { receipt, .. } => {
                passed(&|m| matches!(m, AssetMotion::Receipt { receipt: r } if r == receipt)) > 0
            }
            AssetSource::Donated => {
                passed(&|m| matches!(m, AssetMotion::Accept { asset } if asset == &id)) > 0
            }
            AssetSource::Moved { .. } => true,
        };
        let gone =
            passed(&|m| matches!(m, AssetMotion::WriteOff { asset, .. } if asset == &id)) > 0;
        let lent: u32 = here
            .iter()
            .filter(|d| d.status == Verdict::Passed)
            .filter_map(|d| match d.motion() {
                Some(AssetMotion::Request(r)) if r.asset == id && !r.use_up => r
                    .until
                    .filter(|u| *u > now && r.from <= now)
                    .map(|_| r.count),
                _ => None,
            })
            .sum();
        let damage = passed(&|m| matches!(m, AssetMotion::Damage { asset, .. } if asset == &id));
        let status = if gone {
            "written_off"
        } else if taken_in {
            "held"
        } else {
            "awaiting"
        };
        out.push(AssetView {
            id,
            asset,
            author,
            at,
            status: status.into(),
            lent,
            damage_reports: u32::try_from(damage).unwrap_or(u32::MAX),
        });
    }
    Ok(out)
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
