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
}

pub fn validate(p: &Purchasers, author: &AgentPubKey) -> ExternResult<ValidateCallbackResult> {
    let Some((founder, list)) = before(p)? else {
        return invalid("a purchaser change follows its body or an earlier change of it");
    };
    let change = match p.change {
        Change::Add => PurchaserChange::Add,
        Change::Remove => PurchaserChange::Remove,
        Change::HandOver => PurchaserChange::HandOver,
    };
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

/// The founder and purchasers before `p`.
fn before(p: &Purchasers) -> ExternResult<Option<(AgentPubKey, Vec<AgentPubKey>)>> {
    let Some(prev) = &p.prev else {
        let body = body_at(&AnyLinkableHash::from(p.body.clone()))?;
        return Ok(body.map(|(_, founder)| (founder.clone(), vec![founder])));
    };
    let record = must_get_valid_record(prev.clone())?;
    Ok(match typed(&record)? {
        Some(EntryTypes::Purchasers(q)) if q.body == p.body => Some((q.founder, q.purchasers)),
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
