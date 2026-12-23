//! Who can spend from a body's bank account (ADR 0136). Each change records the list after it
//! and cites the change before it (`None`: the body itself, where the founder is the only
//! purchaser), so a validator checks one step with `sp_asset::holding::check_change`. If two
//! changes cite the same one, readers follow the earlier.

use hdi::prelude::*;
use sp_asset::holding::{check_change, PurchaserChange, PURCHASERS_MAX};

use crate::{body_at, invalid, valid, EntryTypes};

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Eq)]
pub enum Change {
    Add,
    /// Only the founder removes.
    Remove,
    /// The founder hands the founder role to another purchaser.
    HandOver,
    /// Any purchaser replaces the body's payment details (ADR 0139) or insurance line
    /// (LAUNCH A4); `target` is the author.
    Pay,
}

#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Purchasers {
    pub body: ActionHash,
    pub prev: Option<ActionHash>,
    pub change: Change,
    pub target: AgentPubKey,
    /// The list after this change.
    pub founder: AgentPubKey,
    pub purchasers: Vec<AgentPubKey>,
    /// The body's payment details after this change (ADR 0139).
    #[serde(default)]
    pub pay: Option<String>,
    /// The body's insurance line after this change (LAUNCH A4).
    #[serde(default)]
    pub insurance: Option<String>,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}

pub fn validate(p: &Purchasers, author: &AgentPubKey) -> ExternResult<ValidateCallbackResult> {
    let Some((founder, list, pay, insurance)) = before(p)? else {
        return invalid("a purchaser change follows its body or an earlier change of it");
    };
    let change = match p.change {
        Change::Add => PurchaserChange::Add,
        Change::Remove => PurchaserChange::Remove,
        Change::HandOver => PurchaserChange::HandOver,
        Change::Pay => return validate_pay(p, author, &founder, &list),
    };
    if p.pay != pay || p.insurance != insurance {
        return invalid("a purchaser change keeps the payment details and insurance");
    }
    if let Err(reason) = check_change(change, author, &founder, &p.target, &list) {
        return invalid(&reason);
    }
    let (want_founder, want_list) = after(p.change, &p.target, founder, list);
    if p.founder != want_founder || p.purchasers != want_list {
        return invalid("the purchaser list must be the list before plus this change");
    }
    if p.purchasers.len() > PURCHASERS_MAX {
        return invalid("too many purchasers");
    }
    valid()
}

/// A purchaser replaces the payment details; nobody else changes.
fn validate_pay(
    p: &Purchasers,
    author: &AgentPubKey,
    founder: &AgentPubKey,
    list: &[AgentPubKey],
) -> ExternResult<ValidateCallbackResult> {
    if !list.contains(author) || &p.target != author {
        return invalid("a purchaser sets the payment details");
    }
    if &p.founder != founder || p.purchasers != list {
        return invalid("setting payment details changes nobody");
    }
    if !crate::pay_ok(p.pay.as_deref()) {
        return invalid("payment details are at most 500 characters");
    }
    if !crate::insurance_ok(p.insurance.as_deref()) {
        return invalid("the insurance line is at most 200 characters");
    }
    valid()
}

type Before = (
    AgentPubKey,
    Vec<AgentPubKey>,
    Option<String>,
    Option<String>,
);

/// The founder, purchasers, payment details and insurance line before `p`.
fn before(p: &Purchasers) -> ExternResult<Option<Before>> {
    let Some(prev) = &p.prev else {
        let body = body_at(&AnyLinkableHash::from(p.body.clone()))?;
        return Ok(body.map(|(b, founder)| (founder.clone(), vec![founder], b.pay, b.insurance)));
    };
    let record = must_get_valid_record(prev.clone())?;
    Ok(match typed(&record)? {
        Some(EntryTypes::Purchasers(q)) if q.body == p.body => {
            Some((q.founder, q.purchasers, q.pay, q.insurance))
        }
        _ => None,
    })
}

fn after(
    change: Change,
    target: &AgentPubKey,
    founder: AgentPubKey,
    mut list: Vec<AgentPubKey>,
) -> (AgentPubKey, Vec<AgentPubKey>) {
    match change {
        Change::Add => {
            list.push(target.clone());
            (founder, list)
        }
        Change::Remove => {
            list.retain(|k| k != target);
            (founder, list)
        }
        Change::HandOver => (target.clone(), list),
        Change::Pay => (founder, list),
    }
}

/// Decode a record's entry using its declared entry type.
pub(crate) fn typed(record: &Record) -> ExternResult<Option<EntryTypes>> {
    let Some(entry) = record.entry().as_option() else {
        return Ok(None);
    };
    let Some(EntryType::App(def)) = record.action().entry_type() else {
        return Ok(None);
    };
    EntryTypes::deserialize_from_type(def.zome_index, def.entry_index, entry)
}
