//! A holding body's approval is a standing vote (ADR 0136, owner 3 Dec): never closed. It is
//! approved once enough people (the quorum) have marked it and 66% support it. When it falls
//! short (the weekly active count, and so the quorum, rises, or support drops) it gets a grace
//! period, like a moderator (ADR 0095), and regains approval the moment it qualifies again;
//! if the grace period runs out it is frozen until the votes bring it back.
//!
//! Checked at each mark and at the start of each week (when the quorum moves), from the history
//! of marks, so every reader agrees whenever it reads.

use std::collections::BTreeMap;

use sp_active::{week_start, WEEK_US};

use crate::holding::Standing;
use crate::APPROVAL_BASIS_POINTS;

/// How long a body short of approval keeps it.
pub const GRACE_MICROS: i64 = WEEK_US;

/// One mark: `Some(true)` support, `Some(false)` oppose, `None` withdraws it. Pass only marks
/// that count (by people whose votes counted when they marked).
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Mark<A> {
    pub who: A,
    pub at: i64,
    pub support: Option<bool>,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct Tally {
    pub support: u32,
    pub oppose: u32,
}

impl Tally {
    /// Enough marks and 66% support.
    #[must_use]
    pub fn qualifies(self, quorum: u32) -> bool {
        let total = u64::from(self.support) + u64::from(self.oppose);
        total > 0
            && total >= u64::from(quorum)
            && u64::from(self.support) * 10_000 >= u64::from(APPROVAL_BASIS_POINTS) * total
    }
}

/// The body's standing at `now` and the marks counted then. `quorum(at)` is the marks needed
/// at `at`.
pub fn replay<A: Ord + Clone>(
    marks: &[Mark<A>],
    applied_at: i64,
    now: i64,
    mut quorum: impl FnMut(i64) -> u32,
) -> (Standing, Tally) {
    let mut sorted: Vec<&Mark<A>> = marks.iter().filter(|m| m.at <= now).collect();
    sorted.sort_by_key(|m| m.at);
    let mut latest: BTreeMap<A, bool> = BTreeMap::new();
    let mut standing = Standing::Pending;
    let mut tally = Tally::default();
    let mut boundary = week_start(applied_at) + WEEK_US;
    for m in sorted {
        while boundary <= m.at {
            standing = check(standing, tally, boundary, quorum(boundary));
            boundary += WEEK_US;
        }
        match m.support {
            Some(s) => latest.insert(m.who.clone(), s),
            None => latest.remove(&m.who),
        };
        tally = count(&latest);
        standing = check(standing, tally, m.at, quorum(m.at));
    }
    while boundary <= now {
        standing = check(standing, tally, boundary, quorum(boundary));
        boundary += WEEK_US;
    }
    (expire(standing, now), tally)
}

fn count<A>(latest: &BTreeMap<A, bool>) -> Tally {
    let support = latest.values().filter(|s| **s).count();
    let n = |c: usize| u32::try_from(c).unwrap_or(u32::MAX);
    Tally {
        support: n(support),
        oppose: n(latest.len() - support),
    }
}

fn expire(standing: Standing, at: i64) -> Standing {
    match standing {
        Standing::Grace { ends } if at > ends => Standing::Frozen,
        s => s,
    }
}

fn check(standing: Standing, tally: Tally, at: i64, quorum: u32) -> Standing {
    let standing = expire(standing, at);
    match (standing, tally.qualifies(quorum)) {
        (_, true) => Standing::Approved,
        (Standing::Approved, false) => Standing::Grace {
            ends: at + GRACE_MICROS,
        },
        (s, false) => s,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const DAY: i64 = 24 * 60 * 60 * 1_000_000;

    fn mark(who: u8, day: i64, support: Option<bool>) -> Mark<u8> {
        Mark {
            who,
            at: day * DAY,
            support,
        }
    }

    #[test]
    fn approval_waits_for_the_quorum_however_long_it_takes() {
        let marks = [mark(1, 1, Some(true)), mark(2, 40, Some(true))];
        assert_eq!(replay(&marks, 0, 30 * DAY, |_| 2).0, Standing::Pending);
        assert_eq!(replay(&marks, 0, 41 * DAY, |_| 2).0, Standing::Approved);
    }

    #[test]
    fn falling_short_starts_a_grace_period_and_qualifying_again_ends_it() {
        let marks = [
            mark(1, 1, Some(true)),
            mark(2, 1, Some(true)),
            mark(3, 1, Some(true)),
            mark(2, 10, Some(false)),
            mark(3, 10, Some(false)),
        ];
        let (s, t) = replay(&marks, 0, 11 * DAY, |_| 3);
        assert_eq!(s, Standing::Grace { ends: 17 * DAY });
        assert_eq!((t.support, t.oppose), (1, 2));
        assert_eq!(replay(&marks, 0, 18 * DAY, |_| 3).0, Standing::Frozen);
        let mut back = marks.to_vec();
        back.push(mark(2, 12, Some(true)));
        back.push(mark(3, 12, Some(true)));
        assert_eq!(replay(&back, 0, 30 * DAY, |_| 3).0, Standing::Approved);
    }

    #[test]
    fn a_rising_quorum_gives_grace_and_a_frozen_body_can_come_back() {
        let marks = [mark(1, 1, Some(true)), mark(2, 1, Some(true))];
        // The quorum rises to 3 from day 10: grace from the next week's check, then frozen.
        let quorum = |at: i64| if at < 10 * DAY { 2 } else { 3 };
        let (s, _) = replay(&marks, 0, 30 * DAY, quorum);
        assert_eq!(s, Standing::Frozen);
        let mut back = marks.to_vec();
        back.push(mark(3, 31, Some(true)));
        assert_eq!(replay(&back, 0, 32 * DAY, quorum).0, Standing::Approved);
    }

    #[test]
    fn a_withdrawn_mark_no_longer_counts() {
        let marks = [mark(1, 1, Some(true)), mark(1, 2, None)];
        assert_eq!(replay(&marks, 0, DAY + 1, |_| 1).0, Standing::Approved);
        let (s, t) = replay(&marks, 0, 3 * DAY, |_| 1);
        let grace = Standing::Grace {
            ends: 2 * DAY + GRACE_MICROS,
        };
        assert_eq!((s, t), (grace, Tally::default()));
    }
}
