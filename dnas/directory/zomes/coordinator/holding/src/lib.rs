//! Holding bodies (ADR 0136): apply with the holding agreement, mark Support or Oppose, and
//! manage purchasers. Standing is replayed by every reader (`read.rs`), counting only marks by
//! people whose votes count when they marked (not found to be bots, ADR 0118).

mod keys;
mod project;
mod read;

use acting::{create_entry, create_link};
use hdk::prelude::*;
use holding_integrity::{
    Change, HoldingBody, LinkTypes, Purchasers, BODIES_PATH, NEUTRAL, OPPOSE, SUPPORT,
};

pub use project::OpenProjectInput;
pub use read::{BodyView, Mark};

#[derive(Serialize, Deserialize, Debug)]
pub struct MarkInput {
    pub body: ActionHash,
    /// "support", "oppose" or "neutral" (withdraws the mark).
    pub mark: String,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct PurchaserInput {
    pub body: ActionHash,
    /// `add`, `remove` or `hand_over`.
    pub change: String,
    pub agent: AgentPubKey,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct InsuranceInput {
    pub body: ActionHash,
    /// One line; `None` clears it.
    pub insurance: Option<String>,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct PayInput {
    pub body: ActionHash,
    /// A payment page or bank details; `None` clears them.
    pub pay: Option<String>,
}

pub(crate) fn guest_error(message: impl Into<String>) -> WasmError {
    wasm_error!(WasmErrorInner::Guest(message.into()))
}

/// Apply as a holding body: the caller is its founder and first purchaser.
#[hdk_extern]
pub fn apply_holding(body: HoldingBody) -> ExternResult<ActionHash> {
    let hash = create_entry(holding_integrity::EntryTypes::HoldingBody(body))?;
    let path = Path::from(BODIES_PATH).path_entry_hash()?;
    create_link(path, hash.clone(), LinkTypes::Bodies, ())?;
    Ok(hash)
}

#[hdk_extern]
pub fn mark_holding(input: MarkInput) -> ExternResult<ActionHash> {
    let tag = match input.mark.as_str() {
        "support" => SUPPORT,
        "oppose" => OPPOSE,
        "neutral" => NEUTRAL,
        _ => return Err(guest_error("a mark is support, oppose or neutral")),
    };
    let me = acting::me()?;
    create_link(input.body, me, LinkTypes::BodyMarks, LinkTag::new([tag]))
}

/// Add a purchaser (any purchaser), remove one or hand over the founder role (the founder).
#[hdk_extern]
pub fn change_purchasers(input: PurchaserInput) -> ExternResult<ActionHash> {
    let change = match input.change.as_str() {
        "add" => Change::Add,
        "remove" => Change::Remove,
        "hand_over" => Change::HandOver,
        _ => return Err(guest_error("add, remove or hand_over")),
    };
    let tip = read::purchasers(&input.body)?;
    let mut list = tip.purchasers.clone();
    let mut founder = tip.founder.clone();
    match change {
        Change::Add => list.push(input.agent.clone()),
        Change::Remove => list.retain(|k| k != &input.agent),
        Change::HandOver => founder = input.agent.clone(),
        Change::Pay => {}
    }
    let entry = Purchasers {
        pass: None,
        body: input.body.clone(),
        prev: tip.at,
        change,
        target: input.agent,
        founder,
        purchasers: list,
        pay: tip.pay,
        insurance: tip.insurance,
    };
    write_change(entry)
}

/// A purchaser replaces the body's payment details (ADR 0139).
#[hdk_extern]
pub fn set_holding_pay(input: PayInput) -> ExternResult<ActionHash> {
    let tip = read::purchasers(&input.body)?;
    let entry = Purchasers {
        pass: None,
        body: input.body,
        prev: tip.at,
        change: Change::Pay,
        target: acting::me()?,
        founder: tip.founder,
        purchasers: tip.purchasers,
        pay: trimmed(input.pay),
        insurance: tip.insurance,
    };
    write_change(entry)
}

/// A purchaser replaces the body's insurance line (LAUNCH A4).
#[hdk_extern]
pub fn set_holding_insurance(input: InsuranceInput) -> ExternResult<ActionHash> {
    let tip = read::purchasers(&input.body)?;
    let entry = Purchasers {
        pass: None,
        body: input.body,
        prev: tip.at,
        change: Change::Pay,
        target: acting::me()?,
        founder: tip.founder,
        purchasers: tip.purchasers,
        pay: tip.pay,
        insurance: trimmed(input.insurance),
    };
    write_change(entry)
}

fn trimmed(text: Option<String>) -> Option<String> {
    text.map(|p| p.trim().to_string()).filter(|p| !p.is_empty())
}

fn write_change(entry: Purchasers) -> ExternResult<ActionHash> {
    let body = entry.body.clone();
    let hash = create_entry(holding_integrity::EntryTypes::Purchasers(entry))?;
    create_link(body, hash.clone(), LinkTypes::BodyPurchasers, ())?;
    Ok(hash)
}

/// Every body, newest first, with its standing now.
#[hdk_extern]
pub fn list_holding(_: ()) -> ExternResult<Vec<BodyView>> {
    read::all()
}

#[hdk_extern]
pub fn get_holding(body: ActionHash) -> ExternResult<Option<BodyView>> {
    read::one(&body)
}

/// Open the body's asset management project once it is approved (`project.rs`).
#[hdk_extern]
pub fn open_holding_project(input: OpenProjectInput) -> ExternResult<ActionHash> {
    project::open(input)
}

#[derive(Serialize, Deserialize, Debug)]
pub struct KeyInput {
    pub body: ActionHash,
    /// A read-only restricted key from the body's own Stripe account.
    pub key: String,
}

/// Seal the body's read-only payment key to each purchaser (ADR 0140). Returns how many.
#[hdk_extern]
pub fn set_payment_key(input: KeyInput) -> ExternResult<u32> {
    keys::set(input.body, input.key)
}

/// The caller's own copy of the body's payment key, for the desktop's payment checks.
#[hdk_extern]
pub fn open_payment_key(body: ActionHash) -> ExternResult<Option<String>> {
    keys::open(body)
}

/// Give purchasers who joined since the key was set their copy. Returns how many were sealed.
#[hdk_extern]
pub fn reshare_payment_key(body: ActionHash) -> ExternResult<u32> {
    keys::reshare(body)
}
