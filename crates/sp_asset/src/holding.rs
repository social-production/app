//! Holding bodies and their purchasers (ADR 0136). The network approves a body and keeps it
//! under control through Support/Oppose; purchasers are the people with access to its bank.

use crate::APPROVAL_BASIS_POINTS;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Standing {
    /// Its application is still in the network vote.
    Pending,
    /// The application failed.
    Refused,
    Approved,
    /// Support fell below the threshold: it can't be picked for funds or receive assets, and
    /// its assets may only move to another approved body in the same jurisdiction.
    Frozen,
}

/// `applied` is the application vote's result (`None` while voting); `support` and `oppose`
/// count the current Support/Oppose marks.
#[must_use]
pub fn standing(applied: Option<bool>, support: u32, oppose: u32) -> Standing {
    match applied {
        None => Standing::Pending,
        Some(false) => Standing::Refused,
        Some(true) => {
            let total = u64::from(support) + u64::from(oppose);
            if total == 0 || u64::from(support) * 10_000 >= u64::from(APPROVAL_BASIS_POINTS) * total
            {
                Standing::Approved
            } else {
                Standing::Frozen
            }
        }
    }
}

/// How long the network votes on a body's application.
pub const APPLICATION_MICROS: i64 = 7 * 24 * 60 * 60 * 1_000_000;

/// The application's result at `now` for a body applied at `applied_at`: `None` while the vote
/// is open; then whether the marks at the close reached the threshold and `quorum` marks.
#[must_use]
pub fn application(
    applied_at: i64,
    now: i64,
    support: u32,
    oppose: u32,
    quorum: u32,
) -> Option<bool> {
    if now < applied_at.saturating_add(APPLICATION_MICROS) {
        return None;
    }
    let total = u64::from(support) + u64::from(oppose);
    let share = u64::from(support) * 10_000 >= u64::from(APPROVAL_BASIS_POINTS) * total;
    Some(total > 0 && total >= u64::from(quorum) && share)
}

/// Only an approved body can be picked for a fund or receive assets.
#[must_use]
pub fn can_receive(standing: Standing) -> bool {
    standing == Standing::Approved
}

/// The holding agreement version bodies sign now (`docs/legal/HOLDING_AGREEMENT.md`).
pub const AGREEMENT_VERSION: u32 = 1;
/// Most jurisdictions one body lists.
pub const JURISDICTIONS_MAX: usize = 20;
/// Most purchasers one body has.
pub const PURCHASERS_MAX: usize = 50;

/// An ISO 3166 code: a country ("AU") or a subdivision ("AU-VIC").
#[must_use]
pub fn is_jurisdiction(code: &str) -> bool {
    let (country, region) = code
        .split_once('-')
        .map_or((code, None), |(c, r)| (c, Some(r)));
    let country_ok = country.len() == 2 && country.bytes().all(|b| b.is_ascii_uppercase());
    let region_ok = region.is_none_or(|r| {
        (1..=3).contains(&r.len())
            && r.bytes()
                .all(|b| b.is_ascii_uppercase() || b.is_ascii_digit())
    });
    country_ok && region_ok
}

/// What a body's application must say: names, at least one jurisdiction, the current agreement.
pub fn check_body(
    legal_name: &str,
    form: &str,
    registration: &str,
    jurisdictions: &[String],
    agreement: u32,
) -> Result<(), String> {
    crate::check_name(legal_name)?;
    crate::check_name(form).map_err(|_| "a legal form is required".to_string())?;
    crate::check_name(registration).map_err(|_| "a registration number is required".to_string())?;
    if jurisdictions.is_empty() || jurisdictions.len() > JURISDICTIONS_MAX {
        return Err(format!("1 to {JURISDICTIONS_MAX} jurisdictions"));
    }
    if !jurisdictions.iter().all(|j| is_jurisdiction(j)) {
        return Err("jurisdictions are ISO 3166 codes like AU or AU-VIC".into());
    }
    if agreement != AGREEMENT_VERSION {
        return Err(format!("sign holding agreement v{AGREEMENT_VERSION}"));
    }
    Ok(())
}

/// A change to the purchaser list, by `actor`.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum PurchaserChange {
    Add,
    Remove,
    /// The founder hands the founder role to another purchaser.
    HandOver,
}

/// Any purchaser adds; only the founder removes (never themselves) and hands over to another
/// purchaser.
pub fn check_change<K: PartialEq>(
    change: PurchaserChange,
    actor: &K,
    founder: &K,
    target: &K,
    purchasers: &[K],
) -> Result<(), String> {
    let is_purchaser = |k: &K| purchasers.contains(k);
    match change {
        PurchaserChange::Add if !is_purchaser(actor) => {
            Err("only a purchaser adds purchasers".into())
        }
        PurchaserChange::Add if is_purchaser(target) => Err("already a purchaser".into()),
        PurchaserChange::Add => Ok(()),
        _ if actor != founder => Err("only the founder can do that".into()),
        _ if target == founder => Err("the founder can't remove or replace themselves".into()),
        _ if !is_purchaser(target) => Err("not a purchaser".into()),
        _ => Ok(()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn applications() {
        let week = APPLICATION_MICROS;
        assert_eq!(application(0, week - 1, 9, 0, 1), None);
        assert_eq!(application(0, week, 2, 1, 3), Some(true));
        assert_eq!(application(0, week, 2, 1, 4), Some(false));
        assert_eq!(application(0, week, 1, 1, 1), Some(false));
        assert_eq!(application(0, week, 0, 0, 0), Some(false));
    }

    #[test]
    fn bodies() {
        let j = |v: &[&str]| v.iter().map(|s| (*s).to_string()).collect::<Vec<_>>();
        assert!(is_jurisdiction("AU") && is_jurisdiction("AU-VIC") && is_jurisdiction("US-OR"));
        assert!(!is_jurisdiction("AUS") && !is_jurisdiction("au") && !is_jurisdiction("AU-"));
        assert!(check_body("N Inc.", "Association", "A1", &j(&["AU-VIC"]), 1).is_ok());
        assert!(check_body("N Inc.", "Association", "A1", &[], 1).is_err());
        assert!(check_body("N Inc.", "Association", "A1", &j(&["AU"]), 2).is_err());
        assert!(check_body("N Inc.", " ", "A1", &j(&["AU"]), 1).is_err());
    }

    #[test]
    fn standings() {
        assert_eq!(standing(None, 0, 0), Standing::Pending);
        assert_eq!(standing(Some(false), 9, 0), Standing::Refused);
        assert_eq!(standing(Some(true), 0, 0), Standing::Approved);
        assert_eq!(standing(Some(true), 84, 16), Standing::Approved);
        assert_eq!(standing(Some(true), 66, 34), Standing::Approved);
        assert_eq!(standing(Some(true), 41, 59), Standing::Frozen);
        assert!(can_receive(Standing::Approved));
        assert!(!can_receive(Standing::Frozen));
    }

    #[test]
    fn purchasers() {
        use PurchaserChange::{Add, HandOver, Remove};
        let list = ["lena", "dev"];
        assert!(check_change(Add, &"dev", &"lena", &"aisha", &list).is_ok());
        assert!(check_change(Add, &"sam", &"lena", &"aisha", &list).is_err());
        assert!(check_change(Add, &"lena", &"lena", &"dev", &list).is_err());
        assert!(check_change(Remove, &"lena", &"lena", &"dev", &list).is_ok());
        assert!(check_change(Remove, &"dev", &"lena", &"lena", &list).is_err());
        assert!(check_change(Remove, &"lena", &"lena", &"lena", &list).is_err());
        assert!(check_change(HandOver, &"lena", &"lena", &"dev", &list).is_ok());
        assert!(check_change(HandOver, &"lena", &"lena", &"sam", &list).is_err());
    }
}
