//! Which of a person's votes counts (ADR 0191). A vote can be changed until its decision is
//! made: each change is a new vote that names the one it replaces. Every node works out the same
//! answer from the votes it sees, for any moment: the ones cast by then, one for each person.

use std::collections::{BTreeMap, BTreeSet};

/// How often one person can change their vote on one proposal. Integrity refuses a vote further
/// along than this.
pub const MAX_CHANGES: u8 = 10;

/// How many votes of one person on one proposal anyone reads: their earliest. Several devices
/// that haven't heard from each other can each make [`MAX_CHANGES`]; an app that ignores the
/// rules gains nothing by writing more, and nobody fetches them.
pub const READ_MAX: usize = 50;

/// One vote, as far as this rule cares.
#[derive(Clone, Copy, Debug)]
pub struct Cast<'a, P, H> {
    pub person: &'a P,
    pub vote: &'a H,
    /// The earlier vote of the same person it takes the place of.
    pub replaces: Option<&'a H>,
    /// When it was made known.
    pub at: i64,
}

/// The votes that count at `until` (`None`: of all of them), one a person, by position.
///
/// A vote someone replaced by then is out. Of what is left (two devices that didn't know of each
/// other) the later one counts, and at the same microsecond the greater hash, so that every node
/// picks the same. A device whose clock is behind can still change a vote made on one whose clock
/// is ahead, because naming the vote it replaces goes before the time.
#[must_use]
pub fn counting<P: Ord, H: Ord>(casts: &[Cast<'_, P, H>], until: Option<i64>) -> Vec<usize> {
    let by_then = |c: &Cast<'_, P, H>| until.is_none_or(|t| c.at <= t);
    // With whose vote did the replacing: nobody takes out another person's vote.
    let replaced: BTreeSet<(&P, &H)> = casts
        .iter()
        .filter(|c| by_then(c))
        .filter_map(|c| c.replaces.map(|old| (c.person, old)))
        .collect();
    let mut latest: BTreeMap<&P, (i64, &H, usize)> = BTreeMap::new();
    for (i, c) in casts.iter().enumerate() {
        if !by_then(c) || replaced.contains(&(c.person, c.vote)) {
            continue;
        }
        let this = (c.at, c.vote, i);
        latest
            .entry(c.person)
            .and_modify(|kept| *kept = (*kept).max(this))
            .or_insert(this);
    }
    latest.into_values().map(|(_, _, i)| i).collect()
}

/// Where a vote stands in its person's line of changes: 0 for a first vote, otherwise one more
/// than the vote it replaces. `None` when they have made all the changes they can.
#[must_use]
pub fn next_change(replaced: Option<u8>) -> Option<u8> {
    match replaced {
        None => Some(0),
        Some(change) if change < MAX_CHANGES => Some(change + 1),
        Some(_) => None,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// (person, vote, replaces, at)
    type Row = (u8, u8, Option<u8>, i64);

    /// The votes that count, by their hash.
    fn count(rows: &[Row], until: Option<i64>) -> Vec<u8> {
        let casts: Vec<Cast<'_, u8, u8>> = rows
            .iter()
            .map(|(person, vote, replaces, at)| Cast {
                person,
                vote,
                replaces: replaces.as_ref(),
                at: *at,
            })
            .collect();
        counting(&casts, until)
            .into_iter()
            .map(|i| rows[i].1)
            .collect()
    }

    #[test]
    fn a_changed_vote_takes_the_place_of_the_earlier_one() {
        let rows = [(1, 10, None, 5), (2, 20, None, 6), (1, 11, Some(10), 7)];
        assert_eq!(count(&rows, None), [11, 20]);
    }

    #[test]
    fn yes_to_no_and_back_ends_on_the_last() {
        let rows = [
            (1, 12, None, 5),
            (1, 11, Some(12), 6),
            (1, 10, Some(11), 7),
        ];
        assert_eq!(count(&rows, None), [10], "whatever their hashes are");
    }

    #[test]
    fn at_a_moment_only_what_was_cast_by_then_counts() {
        let rows = [(1, 10, None, 5), (1, 11, Some(10), 7)];
        assert_eq!(count(&rows, Some(4)), Vec::<u8>::new());
        assert_eq!(count(&rows, Some(6)), [10], "not changed yet");
        assert_eq!(count(&rows, Some(7)), [11], "the same microsecond counts");
    }

    #[test]
    fn of_two_devices_at_once_the_later_counts_on_every_node() {
        let rows = [(1, 10, None, 5), (1, 11, None, 6)];
        assert_eq!(count(&rows, None), [11]);
        let both = [(1, 10, None, 5), (1, 11, None, 5)];
        let other_way_round = [(1, 11, None, 5), (1, 10, None, 5)];
        assert_eq!(count(&both, None), [11]);
        assert_eq!(count(&other_way_round, None), [11]);
        // Both changed the same vote.
        let forked = [(1, 9, None, 1), (1, 10, Some(9), 5), (1, 11, Some(9), 4)];
        assert_eq!(count(&forked, None), [10]);
    }

    #[test]
    fn a_device_whose_clock_is_behind_can_still_change_a_vote() {
        let rows = [(1, 10, None, 100), (1, 11, Some(10), 40)];
        assert_eq!(count(&rows, None), [11]);
    }

    #[test]
    fn nobody_replaces_another_persons_vote() {
        let rows = [(1, 10, None, 5), (2, 20, Some(10), 6)];
        assert_eq!(count(&rows, None), [10, 20]);
    }

    #[test]
    fn a_vote_whose_predecessor_never_arrived_still_counts() {
        assert_eq!(count(&[(1, 11, Some(10), 7)], None), [11]);
    }

    #[test]
    fn changes_run_out() {
        assert_eq!(next_change(None), Some(0));
        assert_eq!(next_change(Some(0)), Some(1));
        assert_eq!(next_change(Some(MAX_CHANGES - 1)), Some(MAX_CHANGES));
        assert_eq!(next_change(Some(MAX_CHANGES)), None);
    }
}
