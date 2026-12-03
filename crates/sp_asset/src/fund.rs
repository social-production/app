//! Funds (ADR 0136): raise the exact quoted price of one item into a holding body's account.
//! Amounts are in cents of the holding body's currency; times are microseconds.

/// The longest a fund may run: 180 days.
pub const DEADLINE_MAX_MICROS: i64 = 180 * 24 * 60 * 60 * 1_000_000;

/// Where a fund is, as every page shows it.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Stage {
    /// Both projects are still voting on it.
    Proposed,
    Raising,
    /// Fully funded: a purchaser must buy it.
    Buying,
    /// The receipt is posted; members check it.
    CheckReceipt,
    /// The receipt is approved and the asset exists.
    Done,
    /// The deadline passed before it was full: every donor is refunded.
    Refunded,
    /// The votes failed.
    Rejected,
}

/// What a fund knows about itself.
#[derive(Clone, Copy, Debug, Default)]
pub struct Facts {
    /// `Some(true)` once both sides approved, `Some(false)` if either refused.
    pub approved: Option<bool>,
    /// Confirmed donations, less refunds.
    pub raised: u64,
    pub total: u64,
    pub deadline: i64,
    pub receipt_posted: bool,
    pub receipt_approved: bool,
}

#[must_use]
pub fn stage(f: Facts, now: i64) -> Stage {
    match f.approved {
        None => return Stage::Proposed,
        Some(false) => return Stage::Rejected,
        Some(true) => {}
    }
    if f.receipt_approved {
        Stage::Done
    } else if f.receipt_posted {
        Stage::CheckReceipt
    } else if f.total > 0 && f.raised >= f.total {
        Stage::Buying
    } else if now > f.deadline {
        Stage::Refunded
    } else {
        Stage::Raising
    }
}

/// A fund's price and deadline: a price above zero, a deadline after it starts and within
/// [`DEADLINE_MAX_MICROS`].
pub fn check(total: u64, created: i64, deadline: i64) -> Result<(), String> {
    if total == 0 {
        return Err("a fund needs a price".into());
    }
    if deadline <= created {
        return Err("the deadline must be in the future".into());
    }
    if deadline - created > DEADLINE_MAX_MICROS {
        return Err("a fund runs for at most 180 days".into());
    }
    Ok(())
}

/// The bar's colour band: under a third, under two thirds, below full, full.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Band {
    Low,
    Mid,
    High,
    Full,
}

#[must_use]
pub fn band(raised: u64, total: u64) -> Band {
    if total == 0 || raised >= total {
        return Band::Full;
    }
    // Compare raised/total with 1/3 and 2/3 without floating point.
    let three = u128::from(raised) * 3;
    let total = u128::from(total);
    if three < total {
        Band::Low
    } else if three < total * 2 {
        Band::Mid
    } else {
        Band::High
    }
}

/// How much more the fund needs ("the rest" on the donate sheet).
#[must_use]
pub fn remaining(raised: u64, total: u64) -> u64 {
    total.saturating_sub(raised)
}

/// A donation larger than what is left is capped, so a fund never holds more than its price.
#[must_use]
pub fn accepted(amount: u64, raised: u64, total: u64) -> u64 {
    amount.min(remaining(raised, total))
}

/// When the real price comes in lower, members may vote to refund the most recent donors:
/// walk the donations newest first, refunding until the excess is covered.
/// `donations` are (id, amount, at); the result is (id, refund).
#[must_use]
pub fn refund_last<Id: Clone>(donations: &[(Id, u64, i64)], excess: u64) -> Vec<(Id, u64)> {
    let mut newest: Vec<&(Id, u64, i64)> = donations.iter().collect();
    newest.sort_by_key(|d| std::cmp::Reverse(d.2));
    let mut left = excess;
    let mut out = Vec::new();
    for (id, amount, _) in newest {
        if left == 0 {
            break;
        }
        let back = (*amount).min(left);
        left -= back;
        out.push((id.clone(), back));
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    const DAY: i64 = 24 * 60 * 60 * 1_000_000;

    fn facts(raised: u64) -> Facts {
        Facts {
            approved: Some(true),
            raised,
            total: 400,
            deadline: 10 * DAY,
            ..Facts::default()
        }
    }

    #[test]
    fn stages() {
        assert_eq!(stage(Facts::default(), 0), Stage::Proposed);
        assert_eq!(
            stage(
                Facts {
                    approved: Some(false),
                    ..facts(0)
                },
                0
            ),
            Stage::Rejected
        );
        assert_eq!(stage(facts(288), DAY), Stage::Raising);
        assert_eq!(stage(facts(288), 11 * DAY), Stage::Refunded);
        assert_eq!(stage(facts(400), 11 * DAY), Stage::Buying);
        assert_eq!(
            stage(
                Facts {
                    receipt_posted: true,
                    ..facts(400)
                },
                DAY
            ),
            Stage::CheckReceipt
        );
        let done = Facts {
            receipt_posted: true,
            receipt_approved: true,
            ..facts(400)
        };
        assert_eq!(stage(done, DAY), Stage::Done);
    }

    #[test]
    fn checks() {
        assert!(check(389, 0, 21 * DAY).is_ok());
        assert!(check(0, 0, DAY).is_err());
        assert!(check(10, DAY, DAY).is_err());
        assert!(check(10, 0, 181 * DAY).is_err());
    }

    #[test]
    fn bands() {
        assert_eq!(band(41, 320), Band::Low);
        assert_eq!(band(210, 450), Band::Mid);
        assert_eq!(band(288, 400), Band::High);
        assert_eq!(band(400, 400), Band::Full);
        assert_eq!(band(100, 300), Band::Mid);
        assert_eq!(band(200, 300), Band::High);
    }

    #[test]
    fn caps_and_refunds() {
        assert_eq!(remaining(288, 400), 112);
        assert_eq!(accepted(150, 288, 400), 112);
        assert_eq!(accepted(25, 288, 400), 25);
        let donations = [("a", 100, 1), ("b", 30, 3), ("c", 50, 2)];
        assert_eq!(refund_last(&donations, 60), vec![("b", 30), ("c", 30)]);
        assert!(refund_last(&donations, 0).is_empty());
    }
}
