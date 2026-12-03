//! Holding bodies as this space sees them (ADR 0136): their standing, from the caller's own
//! directory cell (`holding/get_holding`). Only an approved body is picked for a fund or receives
//! assets; a frozen body's assets move out to an approved body in the same jurisdiction. A body
//! this node can't read yet is not refused here (the directory may lag); readers show it.

use hdk::prelude::*;
use project_integrity::{Asset, AssetMotion};
use sp_asset::holding::{can_receive, Standing};
use sp_asset::transfer;
use sp_governance::Verdict;
use space_scope::guest;

use crate::decisions::{self, Decision};

#[derive(Deserialize, Debug)]
struct Listed {
    jurisdictions: Vec<String>,
}

#[derive(Deserialize, Debug)]
struct BodyView {
    body: Listed,
    standing: String,
}

/// A body's jurisdictions and standing, if the directory lists it.
fn body(id: &ActionHash) -> ExternResult<Option<(Vec<String>, Standing)>> {
    let response = call(
        CallTargetCell::OtherRole("directory".into()),
        ZomeName::from("holding"),
        "get_holding".into(),
        None,
        id.clone(),
    )?;
    let view: Option<BodyView> = match response {
        ZomeCallResponse::Ok(io) => io.decode().map_err(|e| guest(&e.to_string()))?,
        other => return Err(guest(&format!("holding/get_holding: {other:?}"))),
    };
    Ok(view.and_then(|v| Standing::parse(&v.standing).map(|s| (v.body.jurisdictions, s))))
}

/// Refuse a holder the directory lists but hasn't approved (pending, refused or frozen).
pub fn may_receive(holder: &ActionHash) -> ExternResult<()> {
    match body(holder)? {
        Some((_, standing)) if !can_receive(standing) => Err(guest(
            "That holding body isn't approved, so it can't hold new assets or funds.",
        )),
        _ => Ok(()),
    }
}

/// Whether `asset` may move to the body `to`.
pub fn may_transfer(asset: &ActionHash, to: &ActionHash) -> ExternResult<()> {
    let a: Option<Asset> = get(asset.clone(), GetOptions::network())?
        .and_then(|r| r.entry().to_app_option().ok().flatten());
    let Some(a) = a else {
        return Err(guest("That asset isn't recorded."));
    };
    let from = holder_now(&decisions::of(&a.manager)?, asset, &a.holder);
    let from = body(&from)?;
    let to = body(to)?;
    transfer::check(
        from.as_ref().map(|(p, s)| (p.as_slice(), *s)),
        to.as_ref().map(|(p, s)| (p.as_slice(), *s)),
    )
    .map_err(|e| guest(&e))
}

/// The asset's legal holder after its manager's newest passed transfer.
pub fn holder_now(here: &[Decision], asset: &ActionHash, first: &ActionHash) -> ActionHash {
    here.iter()
        .filter(|d| d.status == Verdict::Passed)
        .filter_map(|d| match d.motion() {
            Some(AssetMotion::Transfer { asset: a, to }) if a == asset => {
                Some((d.closed_at, to.clone()))
            }
            _ => None,
        })
        .max_by_key(|(at, _)| *at)
        .map_or_else(|| first.clone(), |(_, to)| to)
}
