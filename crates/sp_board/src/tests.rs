use crate::{replay, week_start, Act, Kind, Standing, GRACE_US, WEEK_US};

const ME: u8 = 0;
const DAY: i64 = 24 * 60 * 60 * 1_000_000;

fn volunteer(at: i64, on: bool) -> Act<u8> {
    Act {
        who: ME,
        at,
        kind: Kind::Volunteer(on),
    }
}

fn vote(who: u8, at: i64, v: Option<bool>) -> Act<u8> {
    Act {
        who,
        at,
        kind: Kind::Vote(v),
    }
}

fn yes_votes(from: u8, n: u8, at: i64) -> Vec<Act<u8>> {
    (from..from + n).map(|w| vote(w, at, Some(true))).collect()
}

#[test]
fn a_candidate_with_the_quorum_and_66_percent_yes_is_seated() {
    let mut acts = vec![volunteer(1, true)];
    acts.extend(yes_votes(1, 3, 2));
    let s = replay(&ME, &acts, 10, |_| 3);
    assert_eq!(s.standing, Standing::Moderator);
    assert_eq!(s.seated_at, Some(2));
    assert_eq!((s.stats.yes, s.stats.no), (3, 0));
}

#[test]
fn short_of_the_quorum_or_the_share_stays_a_candidate() {
    let mut acts = vec![volunteer(1, true)];
    acts.extend(yes_votes(1, 2, 3));
    assert_eq!(replay(&ME, &acts, 10, |_| 3).standing, Standing::Candidate);
    // (Votes count one at a time: the no votes come first, or 2 yes + 1 no would seat.)
    acts.extend([vote(5, 2, Some(false)), vote(6, 2, Some(false))]);
    // 2 yes of 4: enough votes, 50% yes.
    assert_eq!(replay(&ME, &acts, 10, |_| 3).standing, Standing::Candidate);
}

#[test]
fn votes_on_someone_not_volunteering_seat_nobody() {
    let acts = yes_votes(1, 5, 2);
    assert_eq!(replay(&ME, &acts, 10, |_| 3).standing, Standing::None);
}

#[test]
fn approval_below_66_percent_removes_a_moderator_at_once() {
    let mut acts = vec![volunteer(1, true)];
    acts.extend(yes_votes(1, 3, 2));
    acts.extend([vote(7, 5, Some(false)), vote(8, 5, Some(false))]);
    let s = replay(&ME, &acts, 10, |_| 3);
    assert_eq!(s.standing, Standing::None);
    assert_eq!(s.removed_at, Some(5));
}

#[test]
fn a_moderator_short_of_the_quorum_gets_a_week_then_is_removed() {
    let mut acts = vec![volunteer(1, true)];
    acts.extend(yes_votes(1, 3, 2));
    // The network grows: from next week three votes are no longer enough.
    let next = week_start(1) + WEEK_US;
    let quorum = move |at: i64| if at >= next { 5 } else { 3 };
    assert_eq!(
        replay(&ME, &acts, next - 1, quorum).standing,
        Standing::Moderator
    );
    // Every reader sees the same grace period, whenever it reads.
    for now in [next, next + DAY, next + GRACE_US] {
        let s = replay(&ME, &acts, now, quorum);
        assert_eq!(
            s.standing,
            Standing::Grace {
                ends: next + GRACE_US
            }
        );
    }
    let s = replay(&ME, &acts, next + GRACE_US + 1, quorum);
    assert_eq!(s.standing, Standing::None);
    assert_eq!(s.removed_at, Some(next + GRACE_US));
}

#[test]
fn reaching_the_quorum_again_ends_the_grace_period() {
    let mut acts = vec![volunteer(1, true)];
    acts.extend(yes_votes(1, 3, 2));
    let next = week_start(1) + WEEK_US;
    let quorum = move |at: i64| if at >= next { 5 } else { 3 };
    assert!(matches!(
        replay(&ME, &acts, next + DAY, quorum).standing,
        Standing::Grace { .. }
    ));
    acts.extend(yes_votes(10, 2, next + 2 * DAY));
    let s = replay(&ME, &acts, next + 3 * DAY, quorum);
    assert_eq!(s.standing, Standing::Moderator);
    assert_eq!(s.stats.votes(), 5);
}

#[test]
fn withdrawing_ends_the_role_and_the_votes_stay_for_next_time() {
    let mut acts = vec![volunteer(1, true)];
    acts.extend(yes_votes(1, 3, 2));
    acts.push(volunteer(5, false));
    let s = replay(&ME, &acts, 10, |_| 3);
    assert_eq!((s.standing, s.removed_at), (Standing::None, Some(5)));
    acts.push(volunteer(8, true));
    // web keeps standing votes after removal: volunteering again seats them at once.
    assert_eq!(replay(&ME, &acts, 10, |_| 3).standing, Standing::Moderator);
}

#[test]
fn own_votes_are_ignored_and_neutral_withdraws_a_vote() {
    let mut acts = vec![volunteer(1, true), vote(ME, 2, Some(true))];
    acts.extend(yes_votes(1, 2, 2));
    acts.push(vote(3, 3, Some(true)));
    acts.push(vote(3, 4, None));
    let s = replay(&ME, &acts, 10, |_| 4);
    assert_eq!(s.standing, Standing::Candidate);
    assert_eq!(s.stats.votes(), 2);
}

#[test]
fn with_no_quorum_a_volunteer_is_seated_at_once() {
    // web: `required_votes(0) == 0`, and zero votes qualify.
    let s = replay(&ME, &[volunteer(1, true)], 10, |_| 0);
    assert_eq!((s.standing, s.seated_at), (Standing::Moderator, Some(1)));
}

#[test]
fn acts_after_now_and_out_of_order_are_handled() {
    let mut acts = yes_votes(1, 3, 2);
    acts.insert(0, vote(9, 50, Some(false)));
    acts.push(volunteer(1, true));
    let s = replay(&ME, &acts, 10, |_| 3);
    assert_eq!(s.standing, Standing::Moderator);
    assert_eq!(s.stats.votes(), 3);
}

fn founding(at: i64) -> Act<u8> {
    Act {
        who: ME,
        at,
        kind: Kind::Founding,
    }
}

#[test]
fn a_founder_is_seated_at_the_start_and_stays_short_of_the_quorum() {
    // ADR 0126: nobody has voted yet, so a founder isn't put on grace for the quorum.
    let s = replay(&ME, &[founding(0)], WEEK_US * 5, |_| 3);
    assert_eq!(
        (s.standing, s.seated_at, s.founding),
        (Standing::Moderator, Some(0), true)
    );
}

#[test]
fn votes_still_remove_a_founder_and_then_the_usual_rules_apply() {
    let mut acts = vec![founding(0)];
    acts.extend((10..13).map(|who| vote(who, 5, Some(false))));
    let s = replay(&ME, &acts, 10, |_| 3);
    assert_eq!(
        (s.standing, s.removed_at, s.founding),
        (Standing::None, Some(5), false)
    );
    // Volunteering again is an ordinary candidacy: 66% yes and the quorum, no founding pass.
    acts.extend(yes_votes(3, 2, 6));
    acts.push(volunteer(8, true));
    assert_eq!(replay(&ME, &acts, 10, |_| 4).standing, Standing::Candidate);
}

#[test]
fn a_founder_who_withdraws_leaves() {
    let s = replay(&ME, &[founding(0), volunteer(4, false)], 10, |_| 3);
    assert_eq!((s.standing, s.founding), (Standing::None, false));
}

/// ADR 0184: a seat gives the power to remove child abuse material only when people voted for
/// it, or its holder is a founder.
#[test]
fn a_volunteer_nobody_voted_for_may_not_remove_anything() {
    let alone = replay(&ME, &[volunteer(1, true)], 10, |_| 0);
    assert_eq!(alone.standing, Standing::Moderator);
    assert!(!alone.may_remove());
    // A friend or two aren't enough; three people are.
    for (votes, may) in [(1, false), (2, false), (3, true)] {
        let mut acts = vec![volunteer(1, true)];
        acts.extend(yes_votes(1, votes, 2));
        assert_eq!(replay(&ME, &acts, 10, |_| 0).may_remove(), may, "{votes}");
    }
    // Enough votes and no seat isn't one either.
    assert!(!replay(&ME, &yes_votes(1, 5, 2), 10, |_| 0).may_remove());
}

#[test]
fn a_founder_may_remove_until_voted_out() {
    assert!(replay(&ME, &[founding(0)], 10, |_| 3).may_remove());
    let mut acts = vec![founding(0)];
    acts.extend((1..4).map(|who| vote(who, 5, Some(false))));
    assert!(!replay(&ME, &acts, 10, |_| 3).may_remove());
    // Back as a volunteer without votes: no longer a founder's seat.
    let acts = [founding(0), volunteer(4, false), volunteer(5, true)];
    let back = replay(&ME, &acts, 10, |_| 0);
    assert_eq!(back.standing, Standing::Moderator);
    assert!(!back.may_remove());
}

/// Owner, 26 Dec 2026: voting any moderator out takes the formula's number of votes, never fewer
/// than three.
#[test]
fn a_few_no_votes_remove_nobody() {
    let no = |n: u8| (1..=n).map(|who| vote(who, 5, Some(false)));
    for (quorum, needed) in [(0, 3), (2, 3), (3, 3), (5, 5)] {
        let founder = |n: u8| {
            let acts: Vec<_> = std::iter::once(founding(0)).chain(no(n)).collect();
            replay(&ME, &acts, 10, |_| quorum)
        };
        let short = founder(needed - 1);
        assert_eq!(short.standing, Standing::Moderator, "quorum {quorum}");
        assert!(short.founding && short.may_remove());
        assert_eq!(founder(needed).standing, Standing::None, "quorum {quorum}");
    }
    // A volunteer seated while nobody votes: the same three.
    let volunteer = |n: u8| {
        let acts: Vec<_> = std::iter::once(volunteer(1, true)).chain(no(n)).collect();
        replay(&ME, &acts, 10, |_| 0).standing
    };
    assert_eq!(volunteer(2), Standing::Moderator);
    assert_eq!(volunteer(3), Standing::None);
}

#[test]
fn the_power_to_remove_takes_the_formulas_votes() {
    // Seated while nobody was active; then five votes are needed, and three aren't enough.
    let quorum = |at: i64| if at >= 2 { 5 } else { 0 };
    let seated = |votes: u8| {
        let mut acts = vec![volunteer(1, true)];
        acts.extend(yes_votes(1, votes, 2));
        replay(&ME, &acts, 10, quorum)
    };
    assert!(matches!(seated(3).standing, Standing::Grace { .. }));
    assert!(!seated(3).may_remove() && !seated(4).may_remove());
    assert!(seated(5).may_remove());
}

#[test]
fn a_seat_short_of_the_number_keeps_the_power_for_its_week_only() {
    let mut acts = vec![volunteer(1, true)];
    acts.extend(yes_votes(1, 3, 2));
    let next = week_start(1) + WEEK_US;
    let quorum = move |at: i64| if at >= next { 5 } else { 3 };
    assert!(replay(&ME, &acts, next - 1, quorum).may_remove());
    assert!(replay(&ME, &acts, next + GRACE_US, quorum).may_remove());
    assert!(!replay(&ME, &acts, next + GRACE_US + 1, quorum).may_remove());
    // And not even that long once people no longer agree, though too few voted to end the seat.
    acts.extend([vote(1, next + 1, None), vote(2, next + 1, Some(false))]);
    let s = replay(&ME, &acts, next + 2, quorum);
    assert!(matches!(s.standing, Standing::Grace { .. }) && !s.may_remove());
}
