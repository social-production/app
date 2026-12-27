//! Holding bodies (ADR 0136): the non-profits and companies that legally hold the network's
//! assets. A body applies by writing its record and signing the holding agreement; the whole
//! network marks it Support or Oppose (links from the body to the voter, never deleted, so every
//! reader replays the same history and `sp_asset::holding::standing` decides). Purchasers, the
//! people who can spend from its bank account, are a chain of snapshots (`purchasers.rs`).
//! Records are never updated or deleted.

mod keys;
mod purchasers;

use hdi::prelude::*;

pub use purchasers::{Change, Purchasers};

/// Mark tags: `[OPPOSE]`, `[SUPPORT]` or `[NEUTRAL]` (the mark withdrawn).
pub const OPPOSE: u8 = 0;
pub const SUPPORT: u8 = 1;
pub const NEUTRAL: u8 = 2;
/// The path every body hangs from, so readers list them with one read.
pub const BODIES_PATH: &str = "holding";
/// Longest link to the body's constitution.
pub const CONSTITUTION_MAX: usize = 500;

/// Payment details (ADR 0139): none, or a short link or bank details.
#[must_use]
pub fn pay_ok(pay: Option<&str>) -> bool {
    pay.is_none_or(|p| !p.trim().is_empty() && p.chars().count() <= CONSTITUTION_MAX)
}

/// Longest insurance line ("Public liability and tools, paid by fund #12, renews Mar").
pub const INSURANCE_MAX: usize = 200;

/// The insurance line (LAUNCH A4): none, or one short line.
#[must_use]
pub fn insurance_ok(insurance: Option<&str>) -> bool {
    insurance.is_none_or(|i| !i.trim().is_empty() && i.chars().count() <= INSURANCE_MAX)
}

/// A body's application. Its author is its founder and first purchaser.
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct HoldingBody {
    pub legal_name: String,
    pub form: String,
    pub registration: String,
    /// ISO 3166 codes where it may hold assets ("AU-VIC", "DE").
    pub jurisdictions: Vec<String>,
    /// The holding agreement version signed (`sp_asset::holding::AGREEMENT_VERSION`).
    pub agreement: u32,
    /// Where its constitution can be read.
    #[serde(default)]
    pub constitution: Option<String>,
    /// How to pay it (ADR 0139): its own payment page or bank details. Purchaser changes carry
    /// it on, and a `Pay` change replaces it.
    #[serde(default)]
    pub pay: Option<String>,
    /// What it is insured for and how it's paid (LAUNCH A4); carried and replaced like `pay`.
    #[serde(default)]
    pub insurance: Option<String>,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}

#[derive(Serialize, Deserialize)]
#[serde(tag = "type")]
#[hdk_entry_types]
#[unit_enum(UnitEntryTypes)]
pub enum EntryTypes {
    HoldingBody(HoldingBody),
    Purchasers(Purchasers),
}

pass_proof::cites!(EntryTypes: HoldingBody, Purchasers);

#[derive(Serialize, Deserialize)]
#[hdk_link_types]
pub enum LinkTypes {
    /// `holding` path → a body, by its founder.
    Bodies,
    /// A body → a purchaser change, by the change's author.
    BodyPurchasers,
    /// A body → the agent marking it; tag `[OPPOSE]`, `[SUPPORT]` or `[NEUTRAL]`.
    BodyMarks,
    /// A body → its asset management project's directory listing, by a purchaser once the
    /// body is approved. Readers take the earliest by someone who was a purchaser.
    BodyProject,
    /// A body or its purchaser change → a purchaser; tag: the body's read-only payment key
    /// sealed to them (ADR 0140 item 3).
    BodyKeys,
}

#[hdk_extern]
pub fn genesis_self_check(_data: GenesisSelfCheckData) -> ExternResult<ValidateCallbackResult> {
    Ok(ValidateCallbackResult::Valid)
}

#[hdk_extern]
pub fn validate(op: Op) -> ExternResult<ValidateCallbackResult> {
    if let Some(reason) = migrate_proof::refused(&op, migrate_proof::Elsewhere::NOTHING)? {
        return invalid(reason);
    }
    match op.flattened::<EntryTypes, LinkTypes>()? {
        FlatOp::CreateEntry(OpEntry::CreateEntry { app_entry, action })
        | FlatOp::CreateRecord(OpRecord::CreateEntry { app_entry, action }) => match app_entry {
            EntryTypes::HoldingBody(b) => validate_body(&b),
            EntryTypes::Purchasers(p) => {
                let origin = migrate_proof::entry_origin(&action, migrate_proof::Kind::Create, &p)?;
                purchasers::validate(&p, &origin.author)
            }
        },
        FlatOp::CreateEntry(OpEntry::UpdateEntry { .. })
        | FlatOp::CreateRecord(OpRecord::UpdateEntry { .. }) => {
            invalid("holding records are never updated")
        }
        FlatOp::CreateRecord(OpRecord::DeleteEntry { .. }) => {
            invalid("holding records are never deleted")
        }
        FlatOp::Link(OpLink::CreateLink { link_type, action })
        | FlatOp::CreateRecord(OpRecord::CreateLink { link_type, action }) => {
            validate_link(link_type, &action)
        }
        FlatOp::Link(OpLink::DeleteLink { .. }) => {
            invalid("holding links are never taken back; a newer mark counts")
        }
        _ => Ok(ValidateCallbackResult::Valid),
    }
}

fn validate_body(b: &HoldingBody) -> ExternResult<ValidateCallbackResult> {
    if let Err(reason) = sp_asset::holding::check_body(
        &b.legal_name,
        &b.form,
        &b.registration,
        &b.jurisdictions,
        b.agreement,
    ) {
        return invalid(&reason);
    }
    let link_ok = b
        .constitution
        .as_ref()
        .is_none_or(|c| !c.trim().is_empty() && c.chars().count() <= CONSTITUTION_MAX);
    if !link_ok {
        return invalid("the constitution link is too long");
    }
    if !pay_ok(b.pay.as_deref()) {
        return invalid("payment details are at most 500 characters");
    }
    if !insurance_ok(b.insurance.as_deref()) {
        return invalid("the insurance line is at most 200 characters");
    }
    valid()
}

fn validate_link(
    link_type: LinkTypes,
    action: &TypedAction<CreateLinkData>,
) -> ExternResult<ValidateCallbackResult> {
    // A carried link is judged as its original author's (ADR 0146).
    let author = &migrate_proof::link_origin(action)?.author;
    let tag = pass_proof::own_tag(&action.tag);
    match link_type {
        LinkTypes::Bodies => {
            let path = AnyLinkableHash::from(Path::from(BODIES_PATH).path_entry_hash()?);
            if action.base_address != path || !tag.is_empty() {
                return invalid("bodies hang from the holding path, with no tag");
            }
            match body_at(&action.target_address)? {
                Some((_, founder)) if &founder == author => valid(),
                _ => invalid("a body is listed by its founder"),
            }
        }
        LinkTypes::BodyPurchasers => {
            let Some(hash) = action.target_address.clone().into_action_hash() else {
                return invalid("a purchaser link points at a change");
            };
            let record = must_get_valid_record(hash)?;
            match purchasers::typed(&record)? {
                Some(EntryTypes::Purchasers(p))
                    if migrate_proof::record_author(&record)? == *author
                        && AnyLinkableHash::from(p.body.clone()) == action.base_address =>
                {
                    valid()
                }
                _ => invalid("a purchaser link is from its body to its author's change"),
            }
        }
        LinkTypes::BodyMarks => {
            if action.target_address.clone().into_agent_pub_key().as_ref() != Some(author) {
                return invalid("a mark is written as yourself");
            }
            if body_at(&action.base_address)?.is_none() {
                return invalid("marks are on a holding body");
            }
            if !matches!(tag, [OPPOSE | SUPPORT | NEUTRAL]) {
                return invalid("a mark is support, oppose or neutral");
            }
            valid()
        }
        LinkTypes::BodyKeys => keys::validate(action),
        LinkTypes::BodyProject => {
            if !tag.is_empty() || action.target_address.clone().into_action_hash().is_none() {
                return invalid("a body's project link points at a listing, with no tag");
            }
            if body_at(&action.base_address)?.is_none() {
                return invalid("a project link is from a holding body");
            }
            valid()
        }
    }
}

/// The body created at `hash`, with its founder.
pub fn body_at(hash: &AnyLinkableHash) -> ExternResult<Option<(HoldingBody, AgentPubKey)>> {
    let Some(hash) = hash.clone().into_action_hash() else {
        return Ok(None);
    };
    let record = must_get_valid_record(hash)?;
    Ok(match purchasers::typed(&record)? {
        Some(EntryTypes::HoldingBody(b)) => Some((b, migrate_proof::record_author(&record)?)),
        _ => None,
    })
}

pub(crate) fn invalid(reason: &str) -> ExternResult<ValidateCallbackResult> {
    Ok(ValidateCallbackResult::Invalid(reason.to_string()))
}

pub(crate) fn valid() -> ExternResult<ValidateCallbackResult> {
    Ok(ValidateCallbackResult::Valid)
}
