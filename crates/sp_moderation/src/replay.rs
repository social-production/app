//! web-backend's `advance_resolution`, replayed: web moves a report's state at each vote and
//! stores it; here every reader replays the counted votes in time order and gets the same
//! state. A person's later vote replaces their earlier one (web updates the row). Once the
//! report is removed or dismissed, later votes change nothing (web refuses them).

use std::collections::BTreeMap;

use crate::thresholds::Thresholds;
use crate::{People, Reason, Resolution};

const DAY_MICROS: i64 = 86_400_000_000;

/// One counted vote: when, who, and yes (take it down) or no.
#[derive(Clone, Debug)]
pub struct Ballot<K> {
    pub at: i64,
    pub voter: K,
    pub yes: bool,
}

/// Where the report ended up, with the votes that got it there.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Outcome {
    pub resolution: Resolution,
    pub yes: u32,
    pub no: u32,
}

/// Replay `ballots` (any order) on a report about an item created at `created_at` (micros).
/// `people` is the item's eligible audience (author left out) and `score` its popularity,
/// both as read now; each vote is weighed with the item's age at that vote, as on web.
#[must_use]
pub fn replay<K: Ord + Clone>(
    reason: Reason,
    people: impl Into<People>,
    score: u32,
    created_at: i64,
    ballots: &[Ballot<K>],
) -> Outcome {
    let people = people.into();
    run(reason, created_at, ballots, |age| {
        Thresholds::at(reason, people, age, score)
    })
}

/// `replay` for an item of a private space (`Thresholds::in_private`).
#[must_use]
pub fn replay_private<K: Ord + Clone>(
    reason: Reason,
    people: impl Into<People>,
    score: u32,
    created_at: i64,
    ballots: &[Ballot<K>],
) -> Outcome {
    let people = people.into();
    run(reason, created_at, ballots, |age| {
        Thresholds::at(reason, people, age, score).in_private()
    })
}

/// `replay` for a direct or group chat message (`Thresholds::chat`, web's 1:1 path).
#[must_use]
pub fn replay_chat<K: Ord + Clone>(
    reason: Reason,
    audience: u32,
    created_at: i64,
    ballots: &[Ballot<K>],
) -> Outcome {
    run(reason, created_at, ballots, |age| {
        Thresholds::chat(reason, audience, age)
    })
}

fn run<K: Ord + Clone>(
    reason: Reason,
    created_at: i64,
    ballots: &[Ballot<K>],
    bars: impl Fn(u32) -> Thresholds,
) -> Outcome {
    let mut sorted: Vec<&Ballot<K>> = ballots.iter().collect();
    sorted.sort_by_key(|b| b.at);
    let mut votes: BTreeMap<K, bool> = BTreeMap::new();
    let mut state = Resolution::Open;
    for ballot in sorted {
        votes.insert(ballot.voter.clone(), ballot.yes);
        let (yes, no) = counts(&votes);
        let t = bars(age_days(created_at, ballot.at));
        state = advance(reason, state, yes, no, &t);
        if !state.active() {
            return Outcome {
                resolution: state,
                yes,
                no,
            };
        }
    }
    let (yes, no) = counts(&votes);
    Outcome {
        resolution: state,
        yes,
        no,
    }
}

fn counts<K>(votes: &BTreeMap<K, bool>) -> (u32, u32) {
    let yes = votes.values().filter(|v| **v).count();
    let no = votes.len() - yes;
    (to_u32(yes), to_u32(no))
}

fn to_u32(n: usize) -> u32 {
    u32::try_from(n).unwrap_or(u32::MAX)
}

/// Whole days between creation and `at` (web's `age_days < 1` is day 0).
#[must_use]
pub fn age_days(created_at: i64, at: i64) -> u32 {
    u32::try_from((at - created_at).max(0) / DAY_MICROS).unwrap_or(u32::MAX)
}

/// web's `advance_resolution`: from `open` a report lands on `under_review` first; serious
/// harm may go on to `hidden` in the same step; deletion takes a later vote, except in a
/// 1:1 chat.
fn advance(reason: Reason, current: Resolution, yes: u32, no: u32, t: &Thresholds) -> Resolution {
    let next = step(reason, current, yes, no, t);
    if next == current || !next.active() {
        return next;
    }
    if next == Resolution::UnderReview {
        match step(reason, Resolution::UnderReview, yes, no, t) {
            Resolution::Hidden => return Resolution::Hidden,
            Resolution::Removed if t.tiny => return Resolution::Removed,
            _ => {}
        }
    }
    next
}

/// web's `next_resolution`.
fn step(reason: Reason, current: Resolution, yes: u32, no: u32, t: &Thresholds) -> Resolution {
    let reviewing = matches!(current, Resolution::UnderReview | Resolution::Hidden);
    // In public, votes never end a child abuse report: whoever posted it could bring friends.
    let ends = reason != Reason::ChildAbuse || t.private;
    if ends && reviewing && !t.can_still_delete(yes, no) {
        return Resolution::Dismissed;
    }
    if current == Resolution::Open && yes >= 1 {
        if t.tiny && t.delete_ready(yes, no) {
            return Resolution::Removed;
        }
        return Resolution::UnderReview;
    }
    if reviewing && t.delete_ready(yes, no) {
        return Resolution::Removed;
    }
    if current == Resolution::UnderReview && t.hide_ready(reason, yes, no) {
        return Resolution::Hidden;
    }
    // Hiding for child abuse lasts only while the votes hold it up (`hiding`).
    if reason == Reason::ChildAbuse
        && current == Resolution::Hidden
        && !t.hide_ready(reason, yes, no)
    {
        return Resolution::UnderReview;
    }
    if current.active() {
        current
    } else {
        Resolution::Open
    }
}

#[cfg(test)]
mod tests;
