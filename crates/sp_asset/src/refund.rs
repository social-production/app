//! What the holding body still owes donors (ADR 0136): everything when a fund fails, and, once
//! members vote to refund a surplus (a lower price left more raised than needed), the newest
//! donations first.

use crate::fund::{refund_last, Stage};

/// A donation as a fund's reader sees it: (id, amount, at).
pub type Given<Id> = (Id, u64, i64);

/// Refunds still due, as (donation, amount). `refunded` are refunds already recorded, as
/// (donation they return, amount); `raised` is donations less those refunds; `refund_surplus`
/// is whether a vote to refund the surplus passed (a vote to move it elsewhere refunds nothing).
#[must_use]
pub fn owed<Id: Clone + PartialEq>(
    donations: &[Given<Id>],
    refunded: &[(Id, u64)],
    stage: Stage,
    (raised, total): (u64, u64),
    refund_surplus: bool,
) -> Vec<(Id, u64)> {
    let left: Vec<Given<Id>> = donations
        .iter()
        .map(|(id, amount, at)| {
            let back: u64 = refunded
                .iter()
                .filter(|(of, _)| of == id)
                .map(|(_, a)| *a)
                .sum();
            (id.clone(), amount.saturating_sub(back), *at)
        })
        .filter(|(_, amount, _)| *amount > 0)
        .collect();
    match stage {
        Stage::Refunded | Stage::Rejected => left.into_iter().map(|(id, a, _)| (id, a)).collect(),
        _ if refund_surplus => refund_last(&left, raised.saturating_sub(total)),
        _ => Vec::new(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const GIVEN: [Given<u8>; 3] = [(1, 500, 10), (2, 300, 20), (3, 200, 30)];

    #[test]
    fn a_failed_fund_owes_everyone_what_is_left() {
        let due = owed(&GIVEN, &[(2, 100)], Stage::Refunded, (900, 2_000), false);
        assert_eq!(due, vec![(1, 500), (2, 200), (3, 200)]);
        let all_back = [(1, 500), (2, 300), (3, 200)];
        assert!(owed(&GIVEN, &all_back, Stage::Rejected, (0, 1_000), false).is_empty());
    }

    #[test]
    fn a_refunded_surplus_goes_back_to_the_newest_donors() {
        // Raised 1000, new price 750: until members decide, nothing is owed.
        assert!(owed(&GIVEN, &[], Stage::Buying, (1_000, 750), false).is_empty());
        // They vote to refund it: 250 back, newest first.
        let due = owed(&GIVEN, &[], Stage::Buying, (1_000, 750), true);
        assert_eq!(due, vec![(3, 200), (2, 50)]);
        // Once 200 of it is refunded, 50 is left on the next newest.
        let due = owed(&GIVEN, &[(3, 200)], Stage::Buying, (800, 750), true);
        assert_eq!(due, vec![(2, 50)]);
    }

    #[test]
    fn a_fund_on_track_owes_nothing() {
        assert!(owed(&GIVEN, &[], Stage::Raising, (1_000, 2_000), true).is_empty());
        assert!(owed(&GIVEN, &[], Stage::Done, (1_000, 1_000), true).is_empty());
    }
}
