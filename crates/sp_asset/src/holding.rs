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

/// Only an approved body can be picked for a fund or receive assets.
#[must_use]
pub fn can_receive(standing: Standing) -> bool {
    standing == Standing::Approved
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
