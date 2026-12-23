//! Assets and funds (ADR 0136). Writes link each record where readers look: a manager space
//! lists its assets (`Assets`), a space and the manager list a fund (`Funds`), and a fund or a
//! request lists its payments, receipts and hand-overs (`AssetHistory`). Decisions about them are
//! ordinary proposals (`governance::propose` with `ProposalKind::Asset`); `read.rs` replays them.

mod bodies;
mod decisions;
mod funds;
mod handovers;
mod loans;
mod read;
mod requests;

use acting::{create_entry, create_link};
use hdk::prelude::*;
use project_integrity::{Asset, Donation, EntryTypes, Fund, HandOver, LinkTypes, Receipt};
use space_scope::{enter, guest, touch, In};

pub use funds::FundView;
pub use handovers::StepView;
pub use loans::LoanView;
pub use read::{AssetView, PaymentView};
pub use requests::RequestView;

/// Record an asset in the current space (its manager). It counts once a vote takes it in.
#[hdk_extern]
pub fn record_asset(call: In<Asset>) -> ExternResult<ActionHash> {
    let asset = enter(call)?;
    if asset.manager != space_scope::current()? {
        return Err(guest("Record assets in the project that manages them."));
    }
    bodies::may_receive(&asset.holder)?;
    let hash = create_entry(EntryTypes::Asset(asset))?;
    create_link(space_scope::base()?, hash.clone(), LinkTypes::Assets, ())?;
    touch()?;
    Ok(hash)
}

/// Start a fund from the current space (the one raising it). Both spaces then vote on it.
#[hdk_extern]
pub fn start_fund(call: In<Fund>) -> ExternResult<ActionHash> {
    let fund = enter(call)?;
    if fund.space != space_scope::current()? {
        return Err(guest("Start a fund from the project raising it."));
    }
    bodies::may_receive(&fund.holder)?;
    let manager = fund.manager.clone();
    let hash = create_entry(EntryTypes::Fund(fund))?;
    create_link(space_scope::base()?, hash.clone(), LinkTypes::Funds, ())?;
    if manager != space_scope::current()? {
        create_link(manager, hash.clone(), LinkTypes::Funds, ())?;
    }
    touch()?;
    Ok(hash)
}

/// A purchaser records a payment the provider confirmed, or a refund.
#[hdk_extern]
pub fn record_payment(call: In<Donation>) -> ExternResult<ActionHash> {
    let payment = enter(call)?;
    let fund = payment.fund.clone();
    if read::payments(&fund)?
        .iter()
        .any(|p| p.reference == payment.reference)
    {
        return Err(guest("That payment is already recorded."));
    }
    let hash = create_entry(EntryTypes::Donation(payment))?;
    create_link(fund, hash.clone(), LinkTypes::AssetHistory, ())?;
    Ok(hash)
}

/// The purchaser who bought it posts the receipt; members then vote it is right.
#[hdk_extern]
pub fn post_receipt(call: In<Receipt>) -> ExternResult<ActionHash> {
    let receipt = enter(call)?;
    let fund = receipt.fund.clone();
    let hash = create_entry(EntryTypes::Receipt(receipt))?;
    create_link(fund, hash.clone(), LinkTypes::AssetHistory, ())?;
    touch()?;
    Ok(hash)
}

/// Sign that a requested asset was sent or received.
#[hdk_extern]
pub fn sign_hand_over(call: In<HandOver>) -> ExternResult<ActionHash> {
    let hand_over = enter(call)?;
    let hash = create_entry(EntryTypes::HandOver(hand_over.clone()))?;
    handovers::link(&hand_over, &hash)?;
    touch()?;
    Ok(hash)
}

/// The current space's assets (as their manager), with where each stands.
#[hdk_extern]
pub fn inventory(call: In<()>) -> ExternResult<Vec<AssetView>> {
    enter(call)?;
    read::inventory()
}

/// Funds the current space raises or will manage, newest first.
#[hdk_extern]
pub fn funds(call: In<()>) -> ExternResult<Vec<FundView>> {
    enter(call)?;
    funds::funds()
}

/// One fund's payments and refunds, oldest first.
#[hdk_extern]
pub fn fund_payments(call: In<ActionHash>) -> ExternResult<Vec<PaymentView>> {
    let fund = enter(call)?;
    read::payments(&fund)
}

/// Requests for assets in the current space: either half, with who won and the hand-over.
#[hdk_extern]
pub fn requests(call: In<()>) -> ExternResult<Vec<RequestView>> {
    enter(call)?;
    requests::list()
}

#[derive(Serialize, Deserialize, Debug)]
pub struct TransferInput {
    pub asset: ActionHash,
    pub to: ActionHash,
}

/// Whether an asset may move to another holding body; `governance::propose` asks before filing
/// a `Transfer`.
#[hdk_extern]
pub fn check_transfer(call: In<TransferInput>) -> ExternResult<()> {
    let input = enter(call)?;
    bodies::may_transfer(&input.asset, &input.to)
}
