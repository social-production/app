//! Assets (ADR 0136): anything but money, legally held by a directory holding body and looked
//! after by an asset management space. A member of that space writes the record; it counts once
//! a passed vote takes it in (an `Accept` for donated goods, a `Receipt` for a bought one), which
//! readers check. Rules from `sp_asset`.

use hdi::prelude::*;
use sp_asset::{check_name, check_unit, Counting};
use sp_core::limits::{text_ok, LONG_TEXT_MAX, SHORT_TEXT_MAX};

use crate::links::is_membership;
use crate::{charter_at, invalid, typed_entry, EntryTypes, Place};

/// Most photos on one record.
pub const PHOTOS_MAX: usize = 8;

/// Where an asset came from.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub enum Source {
    /// Given by someone, received and photographed by a member (no value is recorded).
    Donated,
    /// Bought by a fund, with the receipt members approve.
    Bought {
        fund: ActionHash,
        receipt: ActionHash,
    },
    /// Split off or carried over from another record (a quantity moved, a new manager).
    Moved { from: ActionHash },
}

#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Asset {
    /// The asset management space that looks after it (its charter's create hash).
    pub manager: ActionHash,
    /// The writer's `Members` link in the manager.
    pub membership: ActionHash,
    /// The legal holder: a directory `HoldingBody` create hash (another network, so unchecked).
    pub holder: ActionHash,
    pub name: String,
    /// "tools", "materials", "space", "vehicle"…
    pub category: String,
    /// `sp_asset::Counting` id: `each`, `quantity` or `booked`.
    pub counting: String,
    pub count: u32,
    pub unit: Option<String>,
    pub description: String,
    /// Where it is stored: exact for the manager's storage.
    pub place: Option<Place>,
    /// Directory `ScopeImage` hashes.
    pub photos: Vec<EntryHash>,
    pub source: Source,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}

pub fn validate(
    a: &Asset,
    action: &TypedAction<CreateData>,
) -> ExternResult<ValidateCallbackResult> {
    let origin = crate::create_origin(action, a)?;
    let at = origin.time;
    if let Err(reason) = check_fields(a) {
        return invalid(&reason);
    }
    if charter_at(&a.manager)?.is_none() {
        return invalid("an asset is managed by a space");
    }
    let at = Some(at);
    if !is_membership(&a.membership, &origin.author, at, Some(&a.manager))? {
        return invalid("only the manager's members record its assets");
    }
    if let Err(reason) = check_source(a)? {
        return invalid(&reason);
    }
    Ok(ValidateCallbackResult::Valid)
}

fn check_fields(a: &Asset) -> Result<(), String> {
    check_name(&a.name)?;
    if !text_ok(&a.category, SHORT_TEXT_MAX) {
        return Err("an asset needs a category".into());
    }
    let counting = Counting::parse(&a.counting).ok_or("unknown counting")?;
    check_unit(counting, a.unit.as_deref())?;
    let count_ok = match counting {
        Counting::Booked => a.count == 1,
        _ => a.count >= 1,
    };
    if !count_ok {
        return Err("a count of at least one (a booked space is one)".into());
    }
    if a.description.chars().count() > LONG_TEXT_MAX {
        return Err("the description is too long".into());
    }
    if a.photos.len() > PHOTOS_MAX {
        return Err(format!("at most {PHOTOS_MAX} photos"));
    }
    match &a.place {
        Some(p) => crate::place::check(p, &p.label),
        None => Ok(()),
    }
}

fn check_source(a: &Asset) -> ExternResult<Result<(), String>> {
    Ok(match &a.source {
        Source::Donated => Ok(()),
        Source::Bought { fund, receipt } => {
            let fund_ok =
                matches!(entry_at(fund)?, Some(EntryTypes::Fund(f)) if f.manager == a.manager);
            let receipt_ok =
                matches!(entry_at(receipt)?, Some(EntryTypes::Receipt(r)) if &r.fund == fund);
            if fund_ok && receipt_ok {
                Ok(())
            } else {
                Err("a bought asset cites its manager's fund and that fund's receipt".into())
            }
        }
        Source::Moved { from } => match entry_at(from)? {
            Some(EntryTypes::Asset(_)) => Ok(()),
            _ => Err("a moved asset cites the asset it came from".into()),
        },
    })
}

/// The record created at `hash`, decoded.
pub(crate) fn entry_at(hash: &ActionHash) -> ExternResult<Option<EntryTypes>> {
    typed_entry(&must_get_valid_record(hash.clone())?)
}
