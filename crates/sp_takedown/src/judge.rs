use std::collections::{BTreeMap, BTreeSet};

use crate::majority;

/// One moderator's removal of an item, answering a report.
#[derive(Clone, Debug)]
pub struct Removal<A, K> {
    pub id: K,
    pub by: A,
    pub at: i64,
    pub item: K,
    pub report: K,
    pub votes: Vec<Vote<A>>,
}

/// A moderator's vote to put the item back (`yes`) or keep it removed.
#[derive(Clone, Debug)]
pub struct Vote<A> {
    pub by: A,
    pub at: i64,
    pub yes: bool,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Verdict {
    /// It never counted: its author couldn't remove things then, the item was already removed,
    /// the report was already answered, or its author's earlier removal of the item was undone.
    Ignored,
    Stands,
    /// `yes` of the `of` moderators put the item back.
    PutBack {
        at: i64,
        yes: u32,
        of: u32,
    },
}

/// Judge removals (any order, any items), in the order given. `eligible(at)` is everyone who may
/// remove things at `at`: founders on the board, and moderators seated by votes.
///
/// A majority is counted at each vote, among those eligible at that moment. So when moderators
/// leave, someone votes again; a put-back never happens by itself.
pub fn judge<A: Ord + Clone, K: Ord + Clone>(
    all: &[Removal<A, K>],
    eligible: impl Fn(i64) -> BTreeSet<A>,
) -> Vec<Verdict> {
    let mut order: Vec<usize> = (0..all.len()).collect();
    order.sort_by(|a, b| (all[*a].at, &all[*a].id).cmp(&(all[*b].at, &all[*b].id)));
    let mut verdicts = vec![Verdict::Ignored; all.len()];
    // Each item's counted removals so far.
    let mut counted: BTreeMap<&K, Vec<usize>> = BTreeMap::new();
    for i in order {
        let r = &all[i];
        let earlier = counted.entry(&r.item).or_default();
        let barred = earlier.iter().any(|&j| {
            let e = &all[j];
            let undone = matches!(verdicts[j], Verdict::PutBack { at, .. } if at <= r.at);
            !undone || e.report == r.report || e.by == r.by
        });
        if barred || !eligible(r.at).contains(&r.by) {
            continue;
        }
        verdicts[i] = undone(r, &eligible);
        earlier.push(i);
    }
    verdicts
}

fn undone<A: Ord + Clone, K>(r: &Removal<A, K>, eligible: &impl Fn(i64) -> BTreeSet<A>) -> Verdict {
    match settled(r.at, &r.votes, eligible) {
        Some(Settled { at, yes, of }) => Verdict::PutBack { at, yes, of },
        None => Verdict::Stands,
    }
}

/// The moment more than half of the eligible said yes: `yes` of `of`.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Settled {
    pub at: i64,
    pub yes: u32,
    pub of: u32,
}

/// The first vote since `since` that gave yes a majority of those eligible then, each person's
/// latest vote counting.
pub fn settled<A: Ord + Clone>(
    since: i64,
    votes: &[Vote<A>],
    eligible: impl Fn(i64) -> BTreeSet<A>,
) -> Option<Settled> {
    let mut votes: Vec<&Vote<A>> = votes.iter().filter(|v| v.at >= since).collect();
    votes.sort_by_key(|v| v.at);
    let mut latest: BTreeMap<&A, bool> = BTreeMap::new();
    for v in votes {
        latest.insert(&v.by, v.yes);
        if !v.yes {
            continue;
        }
        let may = eligible(v.at);
        let yes = latest
            .iter()
            .filter(|(a, y)| **y && may.contains(a))
            .count();
        if may.contains(&v.by) && majority(yes, may.len()) {
            let n = |n: usize| u32::try_from(n).unwrap_or(u32::MAX);
            return Some(Settled {
                at: v.at,
                yes: n(yes),
                of: n(may.len()),
            });
        }
    }
    None
}

#[cfg(test)]
mod tests {
    use super::*;

    fn removal(id: u8, by: u8, at: i64, report: u8, votes: &[(u8, i64, bool)]) -> Removal<u8, u8> {
        Removal {
            id,
            by,
            at,
            item: 100,
            report,
            votes: votes
                .iter()
                .map(|&(by, at, yes)| Vote { by, at, yes })
                .collect(),
        }
    }

    fn of(people: &[u8]) -> BTreeSet<u8> {
        people.iter().copied().collect()
    }

    #[test]
    fn one_moderator_is_enough_and_anyone_else_is_ignored() {
        let v = judge(&[removal(1, 1, 10, 50, &[])], |_| of(&[1, 2, 3]));
        assert_eq!(v, [Verdict::Stands]);
        let v = judge(&[removal(1, 9, 10, 50, &[])], |_| of(&[1, 2, 3]));
        assert_eq!(v, [Verdict::Ignored]);
    }

    #[test]
    fn it_is_judged_at_its_own_time() {
        // 1 moderates until 20; the removal at 10 stays, one at 30 never counts.
        let who = |at: i64| if at < 20 { of(&[1, 2]) } else { of(&[2]) };
        assert_eq!(judge(&[removal(1, 1, 10, 50, &[])], who), [Verdict::Stands]);
        assert_eq!(
            judge(&[removal(1, 1, 30, 50, &[])], who),
            [Verdict::Ignored]
        );
    }

    #[test]
    fn more_than_half_put_it_back() {
        let half = removal(1, 1, 10, 50, &[(2, 11, true), (3, 12, true)]);
        assert_eq!(judge(&[half], |_| of(&[1, 2, 3, 4])), [Verdict::Stands]);
        let more = removal(1, 1, 10, 50, &[(2, 11, true), (3, 12, true)]);
        assert_eq!(
            judge(&[more], |_| of(&[1, 2, 3])),
            [Verdict::PutBack {
                at: 12,
                yes: 2,
                of: 3
            }]
        );
    }

    #[test]
    fn a_changed_mind_and_an_outsider_don_t_count() {
        let r = removal(
            1,
            1,
            10,
            50,
            &[(2, 11, true), (2, 12, false), (3, 13, true), (9, 14, true)],
        );
        assert_eq!(judge(&[r], |_| of(&[1, 2, 3])), [Verdict::Stands]);
    }

    #[test]
    fn with_one_moderator_they_undo_their_own_and_with_two_both_must_agree() {
        let own = removal(1, 1, 10, 50, &[(1, 11, true)]);
        assert_eq!(
            judge(std::slice::from_ref(&own), |_| of(&[1])),
            [Verdict::PutBack {
                at: 11,
                yes: 1,
                of: 1
            }]
        );
        assert_eq!(judge(&[own], |_| of(&[1, 2])), [Verdict::Stands]);
    }

    #[test]
    fn when_the_remover_is_voted_out_the_other_votes_again() {
        let who = |at: i64| if at < 20 { of(&[1, 2]) } else { of(&[2]) };
        let once = removal(1, 1, 10, 50, &[(2, 11, true)]);
        assert_eq!(judge(&[once], who), [Verdict::Stands]);
        let again = removal(1, 1, 10, 50, &[(2, 11, true), (2, 21, true)]);
        assert_eq!(
            judge(&[again], who),
            [Verdict::PutBack {
                at: 21,
                yes: 1,
                of: 1
            }]
        );
    }

    #[test]
    fn after_a_put_back_it_takes_a_new_report_and_someone_else() {
        let first = removal(1, 1, 10, 50, &[(2, 11, true), (3, 12, true)]);
        let mods = |_| of(&[1, 2, 3]);
        let tries = [
            removal(2, 2, 20, 50, &[]), // the same report
            removal(3, 1, 21, 51, &[]), // the same moderator
            removal(4, 2, 22, 51, &[]), // counts
            removal(5, 3, 23, 52, &[]), // already removed
        ];
        let mut all = vec![first];
        all.extend(tries);
        assert_eq!(
            judge(&all, mods),
            [
                Verdict::PutBack {
                    at: 12,
                    yes: 2,
                    of: 3
                },
                Verdict::Ignored,
                Verdict::Ignored,
                Verdict::Stands,
                Verdict::Ignored,
            ]
        );
    }

    #[test]
    fn votes_from_before_the_removal_mean_nothing() {
        let r = removal(1, 1, 10, 50, &[(1, 5, true)]);
        assert_eq!(judge(&[r], |_| of(&[1])), [Verdict::Stands]);
    }
}
