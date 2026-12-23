//! Funds (ADR 0136): a project raises the exact quoted price of one item, paid straight into the
//! holding body's bank. Both projects vote on the fund (`AssetMotion::Fund`). A purchaser of the
//! body records each payment the provider confirms (`Donation`), any refund, and the receipt once
//! bought; whether the writer is a purchaser is in the directory, so readers check it.

use hdi::prelude::*;
use sp_core::limits::{text_ok, LONG_TEXT_MAX, SHORT_TEXT_MAX};

use crate::asset::entry_at;
use crate::links::is_membership;
use crate::{charter_at, invalid, EntryTypes};

/// Longest price link or payment reference.
pub const LINK_MAX: usize = 500;
/// Longest sealed (encrypted) donor name.
pub const SEALED_MAX: usize = 512;

#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Fund {
    /// The project raising it (for running costs, the manager itself).
    pub space: ActionHash,
    /// The starter's `Members` link in `space`.
    pub membership: ActionHash,
    pub manager: ActionHash,
    /// A directory `HoldingBody` create hash.
    pub holder: ActionHash,
    pub title: String,
    pub description: String,
    pub price_link: String,
    /// In the currency's smallest unit (cents).
    pub total: u64,
    /// ISO 4217, e.g. "AUD".
    pub currency: String,
    /// Used up, or lent and returned.
    pub use_up: bool,
    pub deadline: Timestamp,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub enum Donor {
    Named(AgentPubKey),
    /// The donor's key sealed so only the holding body can read it (for refunds).
    Private(#[serde(with = "serde_bytes")] Vec<u8>),
}

/// A confirmed payment into the fund, or with `refund_of` a payment back.
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Donation {
    pub fund: ActionHash,
    pub amount: u64,
    pub donor: Donor,
    /// The payment provider's id, so one payment is recorded once.
    pub reference: String,
    pub refund_of: Option<ActionHash>,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}

/// What the body paid, written by the purchaser who bought it.
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Receipt {
    pub fund: ActionHash,
    pub amount: u64,
    pub note: String,
    /// Directory `ScopeImage` hashes: the receipt itself, photos of the item.
    pub files: Vec<EntryHash>,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}

pub fn validate_fund(
    f: &Fund,
    action: &TypedAction<CreateData>,
) -> ExternResult<ValidateCallbackResult> {
    let origin = crate::create_origin(action, f)?;
    let at = origin.time;
    let created = at.as_micros();
    if let Err(reason) = sp_asset::fund::check(f.total, created, f.deadline.as_micros()) {
        return invalid(&reason);
    }
    if let Err(reason) = sp_asset::check_name(&f.title) {
        return invalid(&reason);
    }
    if f.description.chars().count() > LONG_TEXT_MAX || !text_ok(&f.price_link, LINK_MAX) {
        return invalid("a fund needs a price link");
    }
    if f.currency.len() != 3 || !f.currency.bytes().all(|b| b.is_ascii_uppercase()) {
        return invalid("a currency is an ISO 4217 code like AUD");
    }
    if charter_at(&f.space)?.is_none() || charter_at(&f.manager)?.is_none() {
        return invalid("a fund is raised by a space for a manager space");
    }
    let at = Some(at);
    if !is_membership(&f.membership, &origin.author, at, Some(&f.space))? {
        return invalid("only members start a fund");
    }
    Ok(ValidateCallbackResult::Valid)
}

pub fn validate_donation(d: &Donation) -> ExternResult<ValidateCallbackResult> {
    if d.amount == 0 || !text_ok(&d.reference, LINK_MAX) {
        return invalid("a payment has an amount and the provider's reference");
    }
    if matches!(&d.donor, Donor::Private(sealed) if sealed.is_empty() || sealed.len() > SEALED_MAX)
    {
        return invalid("a private donor's name is sealed");
    }
    if !matches!(entry_at(&d.fund)?, Some(EntryTypes::Fund(_))) {
        return invalid("a payment is into a fund");
    }
    let Some(of) = &d.refund_of else {
        return Ok(ValidateCallbackResult::Valid);
    };
    match entry_at(of)? {
        Some(EntryTypes::Donation(o))
            if o.fund == d.fund && o.refund_of.is_none() && d.amount <= o.amount =>
        {
            Ok(ValidateCallbackResult::Valid)
        }
        _ => invalid("a refund pays back at most a donation to the same fund"),
    }
}

pub fn validate_receipt(r: &Receipt) -> ExternResult<ValidateCallbackResult> {
    if r.amount == 0 || r.note.chars().count() > SHORT_TEXT_MAX * 10 {
        return invalid("a receipt has the amount paid");
    }
    if r.files.is_empty() || r.files.len() > crate::asset::PHOTOS_MAX {
        return invalid("a receipt has the receipt itself, and at most a few photos");
    }
    if !matches!(entry_at(&r.fund)?, Some(EntryTypes::Fund(_))) {
        return invalid("a receipt is for a fund");
    }
    Ok(ValidateCallbackResult::Valid)
}
