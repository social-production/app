//! Holding bodies and their purchasers (ADR 0136). The network approves a body and keeps it
//! under control through Support/Oppose; purchasers are the people with access to its bank.

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Standing {
    /// Not yet approved: the network is still marking it.
    Pending,
    Approved,
    /// Approved but now short of the quorum or of 66% support, until `ends` (`approval.rs`).
    /// It keeps its approval meanwhile.
    Grace {
        ends: i64,
    },
    /// It lost approval: it can't be picked for funds or receive assets, and its assets may
    /// only move to an approved body in the same jurisdiction. The votes can bring it back.
    Frozen,
}

/// Only an approved body can be picked for a fund or receive assets.
#[must_use]
pub fn can_receive(standing: Standing) -> bool {
    matches!(standing, Standing::Approved | Standing::Grace { .. })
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
        assert!(can_receive(Standing::Approved));
        assert!(can_receive(Standing::Grace { ends: 1 }));
        assert!(!can_receive(Standing::Pending) && !can_receive(Standing::Frozen));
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
