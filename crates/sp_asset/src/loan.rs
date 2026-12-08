//! Loans after they pass (ADR 0138): the managing project alone confirms a return; a loan past
//! its return date is overdue, which flags new requests by its custodian or for its space but
//! never blocks them; from [`WRITE_OFF_AFTER_DAYS`] overdue the manager may vote it written off.

/// Days a loan must be overdue before its manager may propose writing it off.
pub const WRITE_OFF_AFTER_DAYS: i64 = 30;
const DAY_MICROS: i64 = 86_400_000_000;

/// The path a space's loans hang from (a person's hang from their agent key).
#[must_use]
pub fn space_key(seed: &str) -> String {
    format!("loans.space.{seed}")
}

/// Where a passed loan stands.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum LoanState {
    /// Approved, not started yet.
    Booked,
    /// Out, return date not reached.
    Out,
    /// Out after its return date.
    Overdue,
    /// The manager confirmed it came back.
    Returned,
    /// The manager voted it written off.
    WrittenOff,
}

impl LoanState {
    #[must_use]
    pub fn id(self) -> &'static str {
        match self {
            Self::Booked => "booked",
            Self::Out => "out",
            Self::Overdue => "overdue",
            Self::Returned => "returned",
            Self::WrittenOff => "written_off",
        }
    }
}

/// A passed lend's state at `now`, from its dates and whether the manager has confirmed its
/// return or written it off.
#[must_use]
pub fn state(from: i64, until: i64, returned: bool, written_off: bool, now: i64) -> LoanState {
    if written_off {
        LoanState::WrittenOff
    } else if returned {
        LoanState::Returned
    } else if now < from {
        LoanState::Booked
    } else if now <= until {
        LoanState::Out
    } else {
        LoanState::Overdue
    }
}

/// Whole days past the return date (0 before it).
#[must_use]
pub fn days_overdue(until: i64, now: i64) -> i64 {
    if now <= until {
        0
    } else {
        (now - until) / DAY_MICROS
    }
}

/// A write-off of a loan may be proposed at `at`: 30 days after its return date.
#[must_use]
pub fn may_write_off(until: i64, at: i64) -> bool {
    at >= until.saturating_add(WRITE_OFF_AFTER_DAYS * DAY_MICROS)
}

#[cfg(test)]
mod tests {
    use super::*;

    const D: i64 = DAY_MICROS;

    #[test]
    fn a_loan_moves_from_booked_to_overdue() {
        assert_eq!(
            state(10 * D, 20 * D, false, false, 5 * D),
            LoanState::Booked
        );
        assert_eq!(state(10 * D, 20 * D, false, false, 15 * D), LoanState::Out);
        assert_eq!(state(10 * D, 20 * D, false, false, 20 * D), LoanState::Out);
        assert_eq!(
            state(10 * D, 20 * D, false, false, 21 * D),
            LoanState::Overdue
        );
    }

    #[test]
    fn a_return_or_write_off_ends_it() {
        assert_eq!(state(0, D, true, false, 90 * D), LoanState::Returned);
        assert_eq!(state(0, D, true, true, 90 * D), LoanState::WrittenOff);
    }

    #[test]
    fn days_overdue_count_whole_days() {
        assert_eq!(days_overdue(10 * D, 9 * D), 0);
        assert_eq!(days_overdue(10 * D, 10 * D + D / 2), 0);
        assert_eq!(days_overdue(10 * D, 13 * D + 1), 3);
    }

    #[test]
    fn write_off_waits_thirty_days() {
        assert!(!may_write_off(10 * D, 39 * D));
        assert!(may_write_off(10 * D, 40 * D));
    }
}
