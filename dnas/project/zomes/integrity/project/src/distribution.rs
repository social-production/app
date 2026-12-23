//! Sharing what a project produces (LAUNCH §6, ADR 0141, owner 9 Dec). A Distribution plan ticks
//! the methods the project may use. During Activity any member registers a produced `Batch` (a
//! proposal members confirm by vote) that picks one of them. People join a batch's list with a
//! `Claims` link from it to themselves, any time, and leave it any time. Hand-outs are
//! activities on a stage of the distribution plan; ticking someone off (`handed`) takes them off
//! that batch's list. A batch past its use-by date is checked by a member (`UseBy`). A batch
//! delivered to another project is mirrored there (`from`), and one of its members says it
//! arrived (`Arrived`), picking how it is shared.

use hdi::prelude::*;
use sp_distribution::{check_batch, check_methods, keeps_list, BatchTerms, Rule};
use sp_governance::plans::PlanKind;

use crate::plan::Plan;
use crate::{invalid, EntryTypes, ProjectRef, ProposalKind};

/// An activity's `plan_stage` for a stage of the distribution plan: a hand-out.
pub const HAND_OUT_STAGE: &str = "distribution:";
/// The longest a project's name is copied onto a delivery.
const NAME_MAX: usize = 120;

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Distribution {
    /// `sp_distribution::Rule` ids: every way this project may share.
    pub methods: Vec<String>,
    /// A lottery draws whoever missed out last time first.
    pub rotation: bool,
}

/// Where a delivered batch goes, and how it gets there.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Destination {
    pub project: ProjectRef,
    pub name: String,
    /// Asked of a delivery service (else the project delivers it with a drop-off activity).
    pub service: bool,
}

/// The sending side of a delivered batch, on its mirror in the receiving project.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Source {
    pub project: ProjectRef,
    pub name: String,
    /// The batch proposal in the sending project.
    pub batch: ActionHash,
}

/// Something made and ready to share, registered during Activity.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Batch {
    pub item: String,
    pub amount: u32,
    pub unit: String,
    pub photo: Option<EntryHash>,
    pub use_by: Option<Timestamp>,
    /// One of the plan's methods; empty on a mirror until it arrives.
    pub method: String,
    pub to: Option<Destination>,
    pub from: Option<Source>,
    /// An earlier batch of the same thing: whoever is still waiting on it when it runs out moves
    /// onto this one (owner, 9 Dec). The coordinator checks it is a batch here.
    pub follows: Option<ActionHash>,
    /// How much each person gets: one by default; whoever ticks people off is only asked when
    /// someone takes a different amount (owner, 9 Dec).
    pub each: u32,
    /// What's produced is an asset (ADR 0144): the directory `HoldingBody` that holds its legal
    /// title, picked per batch and confirmed in the batch vote (another network, so unchecked).
    /// None until a body exists.
    pub holder: Option<ActionHash>,
    /// Durable things (tools, bikes) are lent and come back; consumables pass to whoever gets them.
    pub durable: bool,
}

impl Batch {
    #[must_use]
    pub fn terms(&self) -> BatchTerms<'_> {
        BatchTerms {
            item: &self.item,
            amount: self.amount,
            unit: &self.unit,
            each: self.each,
            method: &self.method,
            goes_to: self.to.is_some(),
        }
    }

    /// The batch's method, when it has a valid one.
    #[must_use]
    pub fn rule(&self) -> Option<Rule> {
        check_batch(&self.terms()).ok().flatten()
    }
}

/// Only a distribution plan has methods, and they must be valid.
pub fn check(plan: &Plan) -> Result<(), String> {
    match (&plan.distribution, plan.kind) {
        (None, _) => Ok(()),
        (Some(d), PlanKind::Distribution) => check_methods(&d.methods, d.rotation).map(|_| ()),
        (Some(_), _) => Err("only a distribution plan has distribution methods".into()),
    }
}

/// What a validator checks of a batch without reading other records.
pub fn check_batch_entry(b: &Batch) -> Result<(), String> {
    check_batch(&b.terms())?;
    let named = |n: &str| !n.trim().is_empty() && n.chars().count() <= NAME_MAX;
    match (&b.to, &b.from, b.method.is_empty()) {
        (Some(to), None, false) if named(&to.name) => Ok(()),
        (None, Some(from), true) if named(&from.name) => Ok(()),
        (None, None, false) => Ok(()),
        _ => Err("a batch is made here with a method, or arrives from a named project".into()),
    }
}

/// The batch proposed at `hash`, if it is one.
pub fn batch_at(hash: &AnyLinkableHash) -> ExternResult<Option<Batch>> {
    let Some(hash) = hash.clone().into_action_hash() else {
        return Ok(None);
    };
    match crate::typed_entry(&must_get_valid_record(hash)?)? {
        Some(EntryTypes::Proposal(p)) => Ok(match p.kind {
            ProposalKind::Batch(b) => Some(b),
            _ => None,
        }),
        _ => Ok(None),
    }
}

fn to_self(action: &TypedAction<CreateLinkData>) -> ExternResult<bool> {
    let author = migrate_proof::link_origin(action)?.author;
    Ok(action.target_address.clone().into_agent_pub_key() == Some(author))
}

/// "I'd like one": on a batch whose method keeps a list, or a delivery that arrived here (its
/// method is picked on arrival, so the app checks it).
pub fn validate_claim(
    action: &TypedAction<CreateLinkData>,
) -> ExternResult<ValidateCallbackResult> {
    if !to_self(action)? || !pass_proof::own_tag(&action.tag).is_empty() {
        return invalid("people ask for a share for themselves, with no tag");
    }
    match batch_at(&action.base_address)? {
        Some(b) if b.from.is_some() || b.rule().is_some_and(keeps_list) => {
            Ok(ValidateCallbackResult::Valid)
        }
        _ => invalid("interest is shown on a batch whose method keeps a list"),
    }
}

/// A member's check of a batch past its use-by date: tag `[0]` gone off, `[1]` still good.
pub fn validate_use_by(
    action: &TypedAction<CreateLinkData>,
) -> ExternResult<ValidateCallbackResult> {
    if !to_self(action)? || !matches!(pass_proof::own_tag(&action.tag), [0 | 1]) {
        return invalid("a check is gone off or still good, signed by its author");
    }
    match batch_at(&action.base_address)? {
        Some(b) if b.use_by.is_some() => Ok(ValidateCallbackResult::Valid),
        _ => invalid("only a batch with a use-by date is checked"),
    }
}

/// Members vote that a delivery arrived here, and how it is shared (owner, 9 Dec). The
/// coordinator checks `delivery` is a delivery's mirror in this project.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Arrival {
    pub delivery: ActionHash,
    pub method: String,
}

/// An arrival picks a method that keeps it here (not delivery again).
pub fn check_arrival(a: &Arrival) -> Result<(), String> {
    match Rule::parse(&a.method) {
        Some(r) if r != Rule::Deliver => Ok(()),
        _ => Err("an arrival picks how it is shared here".into()),
    }
}
