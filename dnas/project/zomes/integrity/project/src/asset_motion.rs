//! What members vote on about assets and funds (ADR 0136), as `ProposalKind::Asset`. A request or
//! a fund between two spaces is two halves, as links are (ADR 0042): the requester proposes in
//! its own space and mirrors it, naming the first half as `source`, into the manager's. A person
//! borrowing for themselves proposes straight in the manager. As for links, integrity checks
//! each half on its own (the first may be in another network) and readers pair them. The first request to pass wins
//! (`sp_asset::request::winner`), which readers decide.

use hdi::prelude::*;
use sp_asset::request::{check_dates, Use};
use sp_core::limits::{text_ok, LONG_TEXT_MAX, SHORT_TEXT_MAX};

use crate::asset::entry_at;
use crate::{charter_at, EntryTypes, ProjectRef};

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct AssetRequest {
    pub asset: ActionHash,
    /// The asset's network when it isn't this one (a private event's clone asks the commons):
    /// then `asset` can't be checked here.
    pub away: Option<ProjectRef>,
    pub count: u32,
    pub use_up: bool,
    pub from: Timestamp,
    /// The fixed return date of a lend.
    pub until: Option<Timestamp>,
    /// A named custodian borrows straight from the manager (for themselves, or for the space in
    /// `for_space`, ADR 0138): only the manager votes, and the proposer is the custodian.
    pub for_user: bool,
    /// The space the loan is for, by seed and name: the private space a custodian borrows for,
    /// or the requesting space of a mirrored half. The name is all the manager shows of it.
    #[serde(default)]
    pub for_space: Option<BorrowFor>,
    pub note: String,
    /// `Some(s)`: this half mirrors request `s` of the requesting space.
    pub source: Option<ActionHash>,
    /// How it gets there (LAUNCH A3, ADR 0136 "Hand-overs").
    #[serde(default)]
    pub getting: Getting,
}

/// How a requested asset gets to the borrower: they collect it, they ask a delivery service
/// (a service request once this passes), or they raise a fund for the delivery.
#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Eq, Default)]
pub enum Getting {
    #[default]
    Collect,
    Delivery,
    Fund,
}

/// The space a loan is for (ADR 0138): its network seed (how its loans are found) and the name
/// shown on the loan.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct BorrowFor {
    pub seed: String,
    pub name: String,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub enum AssetMotion {
    Request(AssetRequest),
    /// Approve a fund; `source` as for requests.
    Fund {
        fund: ActionHash,
        source: Option<ActionHash>,
    },
    /// The price rose: enlarge the fund to `total`, with proof.
    Resize {
        fund: ActionHash,
        total: u64,
        proof: String,
    },
    /// The price fell: refund the last donors (`to: None`) or move the rest to another fund.
    Surplus {
        fund: ActionHash,
        to: Option<ActionHash>,
        reason: String,
    },
    /// The receipt is right: the asset enters the records.
    Receipt {
        receipt: ActionHash,
    },
    /// The hand-over happened.
    HandOver {
        hand_over: ActionHash,
    },
    /// Donated goods were received as shown.
    Accept {
        asset: ActionHash,
    },
    /// Damage, recorded with no penalty.
    Damage {
        asset: ActionHash,
        note: String,
    },
    /// Broken or used up: it leaves the records (nothing is ever sold).
    WriteOff {
        asset: ActionHash,
        used_up: bool,
        reason: String,
    },
    /// A loan 30 days overdue is lost (ADR 0138): the manager votes it written off.
    WriteOffLoan {
        request: ActionHash,
        reason: String,
    },
    /// Give its management to another space; the legal holder stays.
    Manage {
        asset: ActionHash,
        to: ActionHash,
    },
    /// Move its legal holding to another approved body (a directory `HoldingBody`, another
    /// network, so the coordinator checks its standing): how a frozen body's assets leave it.
    Transfer {
        asset: ActionHash,
        to: ActionHash,
    },
}

impl AssetMotion {
    /// May be proposed by someone who isn't a member of the space.
    #[must_use]
    pub fn mirrored(&self) -> bool {
        match self {
            Self::Request(r) => r.source.is_some() || r.for_user,
            Self::Fund { source, .. } => source.is_some(),
            _ => false,
        }
    }
}

/// What a validator checks without reading other records.
pub fn check(m: &AssetMotion) -> Result<(), String> {
    let text = |s: &String| text_ok(s, LONG_TEXT_MAX);
    match m {
        AssetMotion::Request(r) => {
            let kind = if r.use_up { Use::UseUp } else { Use::Lend };
            let until = r.until.map(|t| t.as_micros());
            check_dates(kind, r.from.as_micros(), until)?;
            if r.count == 0 || r.note.chars().count() > LONG_TEXT_MAX {
                return Err("a request asks for at least one".into());
            }
            match &r.for_space {
                Some(f) if f.seed.is_empty() || !text_ok(&f.name, SHORT_TEXT_MAX) => {
                    Err("a loan for a space names it".into())
                }
                _ => Ok(()),
            }
        }
        AssetMotion::Resize { total, proof, .. } if *total > 0 && text(proof) => Ok(()),
        AssetMotion::Resize { .. } => Err("a bigger fund needs proof of the new price".into()),
        AssetMotion::Surplus { reason, .. }
        | AssetMotion::Damage { note: reason, .. }
        | AssetMotion::WriteOff { reason, .. }
        | AssetMotion::WriteOffLoan { reason, .. }
            if !text(reason) =>
        {
            Err("say what happened".into())
        }
        _ => Ok(()),
    }
}

/// What it cites exists, and it is proposed in a space it concerns.
pub fn check_cited(
    m: &AssetMotion,
    space: &ActionHash,
    at: Timestamp,
) -> ExternResult<Result<(), String>> {
    let fund_spaces = |hash: &ActionHash| -> ExternResult<Option<[ActionHash; 2]>> {
        Ok(match entry_at(hash)? {
            Some(EntryTypes::Fund(f)) => Some([f.space, f.manager]),
            _ => None,
        })
    };
    let manager_of = |hash: &ActionHash| -> ExternResult<Option<ActionHash>> {
        Ok(match entry_at(hash)? {
            Some(EntryTypes::Asset(a)) => Some(a.manager),
            _ => None,
        })
    };
    let ok = |b: bool, why: &str| if b { Ok(()) } else { Err(why.to_string()) };
    Ok(match m {
        AssetMotion::Request(r) => return check_request(r, space),
        AssetMotion::WriteOffLoan { request, .. } => {
            return crate::loans::check_write_off(request, space, at)
        }
        AssetMotion::Fund { fund, .. } => ok(
            fund_spaces(fund)?.is_some_and(|s| s.contains(space)),
            "a fund is approved by its two spaces",
        ),
        AssetMotion::Resize { fund, .. } | AssetMotion::Surplus { fund, .. } => ok(
            fund_spaces(fund)?.is_some_and(|s| s.contains(space)),
            "a fund's spaces decide its size",
        ),
        AssetMotion::Receipt { receipt } => {
            let fund = match entry_at(receipt)? {
                Some(EntryTypes::Receipt(r)) => fund_spaces(&r.fund)?,
                _ => None,
            };
            ok(
                fund.is_some_and(|s| s.contains(space)),
                "a fund's spaces approve its receipt",
            )
        }
        AssetMotion::HandOver { hand_over } => ok(
            matches!(entry_at(hand_over)?, Some(EntryTypes::HandOver(_))),
            "a vote on a hand-over cites it",
        ),
        AssetMotion::Damage { asset, .. } => ok(
            manager_of(asset)?.is_some(),
            "damage is recorded on an asset",
        ),
        AssetMotion::Accept { asset } | AssetMotion::WriteOff { asset, .. } => ok(
            manager_of(asset)?.as_ref() == Some(space),
            "the asset's manager decides",
        ),
        AssetMotion::Transfer { asset, to } => ok(
            matches!(entry_at(asset)?, Some(EntryTypes::Asset(a)) if &a.manager == space && &a.holder != to),
            "the asset's manager moves it to another holding body",
        ),
        AssetMotion::Manage { asset, to } => ok(
            manager_of(asset)?.as_ref() == Some(space) && to != space && charter_at(to)?.is_some(),
            "the manager gives management to another space",
        ),
    })
}

fn check_request(r: &AssetRequest, space: &ActionHash) -> ExternResult<Result<(), String>> {
    let manager = match (&r.away, entry_at(&r.asset)?) {
        (Some(_), _) => None,
        (None, Some(EntryTypes::Asset(a))) => Some(a.manager),
        (None, _) => return Ok(Err("a request names an asset".into())),
    };
    if r.for_user && (r.source.is_some() || manager.as_ref() != Some(space)) {
        return Ok(Err(
            "a personal request is made in the asset's manager".into()
        ));
    }
    // The first half may be in another network (a private event's clone), so, as for links,
    // each half is checked on its own and readers pair them.
    let to_manager = r.away.is_none() && manager.as_ref() == Some(space);
    Ok(if r.source.is_none() || to_manager {
        Ok(())
    } else {
        Err("a mirrored request goes to the asset's manager".into())
    })
}
