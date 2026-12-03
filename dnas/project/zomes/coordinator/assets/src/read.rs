//! Reading assets and payments back (ADR 0136): an asset's standing from its manager's
//! decisions. Funds are in `funds.rs`.

use hdk::prelude::*;
use project_integrity::{Asset, AssetMotion, AssetSource, Donation, Donor, LinkTypes};
use sp_governance::Verdict;

use crate::decisions;

#[derive(Serialize, Deserialize, Debug)]
pub struct AssetView {
    pub id: ActionHash,
    pub asset: Asset,
    pub author: AgentPubKey,
    pub at: Timestamp,
    /// The legal holder now, after any passed transfer.
    pub holder: ActionHash,
    /// `awaiting` (not yet taken in), `held` or `written_off`.
    pub status: String,
    /// How many are lent out now.
    pub lent: u32,
    pub damage_reports: u32,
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

pub fn records<T: TryFrom<SerializedBytes, Error = SerializedBytesError>>(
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
            holder: crate::bodies::holder_now(&here, &id, &asset.holder),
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
