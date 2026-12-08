//! Mirrors of the asset records and calls (ADR 0136) for the asset scenarios (tests can't
//! link two integrity crates).

use holochain::prelude::*;
use serde::{Deserialize, Serialize};

/// Mirrors `holding_integrity::HoldingBody`.
#[derive(Serialize, Debug, Clone)]
pub struct HoldingBody {
    pub legal_name: String,
    pub form: String,
    pub registration: String,
    pub jurisdictions: Vec<String>,
    pub agreement: u32,
    pub constitution: Option<String>,
    pub pay: Option<String>,
}

#[derive(Serialize, Debug)]
pub struct MarkInput {
    pub body: ActionHash,
    pub mark: String,
}

#[derive(Serialize, Debug)]
pub struct PurchaserInput {
    pub body: ActionHash,
    pub change: String,
    pub agent: AgentPubKey,
}

#[derive(Deserialize, Debug)]
pub struct BodyView {
    pub founder: AgentPubKey,
    pub purchasers: Vec<AgentPubKey>,
    pub standing: String,
    pub support: u32,
    pub oppose: u32,
    pub project: Option<ActionHash>,
    pub pay: Option<String>,
    #[serde(default)]
    pub insurance: Option<String>,
}

/// Mirrors the holding zome's `InsuranceInput` (LAUNCH A4).
#[derive(Serialize, Debug)]
pub struct InsuranceInput {
    pub body: ActionHash,
    pub insurance: Option<String>,
}

/// Mirrors the holding zome's `PayInput` (ADR 0139).
#[derive(Serialize, Debug)]
pub struct PayInput {
    pub body: ActionHash,
    pub pay: Option<String>,
}

/// Mirrors the identity zome's `Listing` (a project's directory listing).
#[derive(Serialize, Debug)]
pub struct ListingInput {
    pub network_seed: String,
    pub title: String,
    pub summary: String,
    pub mode: String,
    pub subtype: String,
    pub location_label: String,
    pub phase: String,
    pub tags: Vec<String>,
}

/// Mirrors `project_integrity::{Fund, Donation, Donor, Receipt, Asset, AssetSource, AssetMotion}`.
#[derive(Serialize, Debug)]
pub struct Fund {
    pub space: ActionHash,
    pub membership: ActionHash,
    pub manager: ActionHash,
    pub holder: ActionHash,
    pub title: String,
    pub description: String,
    pub price_link: String,
    pub total: u64,
    pub currency: String,
    pub use_up: bool,
    pub deadline: Timestamp,
}

#[derive(Serialize, Debug)]
pub enum Donor {
    Named(AgentPubKey),
    Private(#[serde(with = "serde_bytes")] Vec<u8>),
}

#[derive(Serialize, Debug)]
pub struct Donation {
    pub fund: ActionHash,
    pub amount: u64,
    pub donor: Donor,
    pub reference: String,
    pub refund_of: Option<ActionHash>,
}

#[derive(Serialize, Debug)]
pub struct Receipt {
    pub fund: ActionHash,
    pub amount: u64,
    pub note: String,
    pub files: Vec<EntryHash>,
}

#[derive(Serialize, Debug)]
pub enum Source {
    Donated,
    Bought {
        fund: ActionHash,
        receipt: ActionHash,
    },
}

#[derive(Serialize, Debug)]
pub struct Asset {
    pub manager: ActionHash,
    pub membership: ActionHash,
    pub holder: ActionHash,
    pub name: String,
    pub category: String,
    pub counting: String,
    pub count: u32,
    pub unit: Option<String>,
    pub description: String,
    pub place: Option<()>,
    pub photos: Vec<EntryHash>,
    pub source: Source,
}

#[derive(Serialize, Debug)]
pub enum Motion {
    Request(AssetRequest),
    HandOver {
        hand_over: ActionHash,
    },
    Fund {
        fund: ActionHash,
        source: Option<ActionHash>,
    },
    Resize {
        fund: ActionHash,
        total: u64,
        proof: String,
    },
    Surplus {
        fund: ActionHash,
        to: Option<ActionHash>,
        reason: String,
    },
    Receipt {
        receipt: ActionHash,
    },
    Accept {
        asset: ActionHash,
    },
    Transfer {
        asset: ActionHash,
        to: ActionHash,
    },
    WriteOffLoan {
        request: ActionHash,
        reason: String,
    },
}

#[derive(Serialize, Debug)]
pub enum ProposalKind {
    Asset(Motion),
}

#[derive(Serialize, Debug)]
pub struct VoteInput {
    pub proposal: ActionHash,
    pub choice: String,
}

#[derive(Deserialize, Debug)]
pub struct FundView {
    pub total: u64,
    pub raised: u64,
    pub owed: Vec<Owed>,
    pub donors: u32,
    pub stage: String,
    pub band: String,
    #[serde(default)]
    pub receipt_by: Option<AgentPubKey>,
}

#[derive(Deserialize, Debug, PartialEq)]
pub struct Owed {
    pub donation: ActionHash,
    pub amount: u64,
}

#[derive(Deserialize, Debug)]
pub struct AssetView {
    pub id: ActionHash,
    pub status: String,
}

/// Mirrors `project_integrity::AssetRequest` (`away` is always `None` here).
#[derive(Serialize, Debug, Clone)]
pub struct AssetRequest {
    pub asset: ActionHash,
    pub away: Option<()>,
    pub count: u32,
    pub use_up: bool,
    pub from: Timestamp,
    pub until: Option<Timestamp>,
    pub for_user: bool,
    pub for_space: Option<BorrowFor>,
    pub note: String,
    pub source: Option<ActionHash>,
}

/// Mirrors `project_integrity::BorrowFor`.
#[derive(Serialize, Debug, Clone)]
pub struct BorrowFor {
    pub seed: String,
    pub name: String,
}

/// Mirrors the assets zome's `LoanView` (the fields checked).
#[derive(Deserialize, Debug)]
pub struct LoanView {
    pub request: ActionHash,
    pub status: String,
    pub state: Option<String>,
    pub days_overdue: i64,
}

#[derive(Serialize, Debug)]
pub enum Side {
    Sent,
    Received,
    Returned,
}

#[derive(Serialize, Debug)]
pub struct HandOver {
    pub request: ActionHash,
    pub side: Side,
    pub membership: Option<ActionHash>,
    pub note: String,
    pub photos: Vec<EntryHash>,
}

#[derive(Deserialize, Debug)]
pub struct RequestView {
    pub id: ActionHash,
    pub status: String,
    pub won: bool,
    pub sent: Option<ActionHash>,
    pub received: Option<ActionHash>,
    pub handed_over: bool,
    /// Both halves' signed hand-overs (only their ids are checked here).
    #[serde(default)]
    pub steps: Vec<StepView>,
    #[serde(default)]
    pub asset_name: String,
}

#[derive(Deserialize, Debug)]
pub struct StepView {
    pub id: ActionHash,
}
