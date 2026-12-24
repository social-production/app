use super::*;

fn b(at: i64, voter: u8, yes: bool) -> Ballot<u8> {
    Ballot { at, voter, yes }
}

#[test]
fn spam_needs_three_yes_votes_in_a_small_audience() {
    let one = [b(1, 1, true)];
    assert_eq!(
        replay(Reason::Spam, 3, 0, 0, &one).resolution,
        Resolution::UnderReview
    );
    let three = [b(1, 1, true), b(2, 2, true), b(3, 3, true)];
    let out = replay(Reason::Spam, 3, 0, 0, &three);
    assert_eq!(out.resolution, Resolution::Removed);
    assert_eq!((out.yes, out.no), (3, 0));
}

#[test]
fn no_votes_dismiss_once_deletion_is_out_of_reach() {
    let votes = [b(1, 1, true), b(2, 2, false), b(3, 3, false)];
    assert_eq!(
        replay(Reason::Spam, 3, 0, 0, &votes).resolution,
        Resolution::Dismissed
    );
}

#[test]
fn a_report_without_counted_yes_stays_open() {
    assert_eq!(
        replay::<u8>(Reason::Spam, 3, 0, 0, &[]).resolution,
        Resolution::Open
    );
    let no = [b(1, 2, false)];
    assert_eq!(
        replay(Reason::Spam, 3, 0, 0, &no).resolution,
        Resolution::Open
    );
}

#[test]
fn serious_harm_hides_before_it_deletes() {
    let votes = [b(1, 1, true), b(2, 2, true), b(3, 3, true)];
    let out = replay(Reason::SeriousHarm, 5, 0, 0, &votes);
    assert_eq!(out.resolution, Resolution::Hidden);
    let more = [&votes[..], &[b(4, 4, true), b(5, 5, true)]].concat();
    assert_eq!(
        replay(Reason::SeriousHarm, 5, 0, 0, &more).resolution,
        Resolution::Removed
    );
}

#[test]
fn a_changed_vote_replaces_the_old_one_and_order_is_by_time() {
    let votes = [b(3, 2, false), b(1, 1, true), b(2, 2, true)];
    let out = replay(Reason::Spam, 3, 0, 0, &votes);
    assert_eq!((out.yes, out.no), (1, 1));
    assert_eq!(out.resolution, Resolution::UnderReview);
}

#[test]
fn votes_after_the_end_change_nothing() {
    let votes = [b(1, 1, true), b(2, 2, true), b(3, 3, true), b(4, 3, false)];
    let out = replay(Reason::Spam, 3, 0, 0, &votes);
    assert_eq!(out.resolution, Resolution::Removed);
    assert_eq!((out.yes, out.no), (3, 0));
}

#[test]
fn one_yes_removes_a_message_in_a_one_to_one_chat() {
    let out = replay_chat(Reason::Spam, 1, 0, &[b(1, 1, true)]);
    assert_eq!(out.resolution, Resolution::Removed);
    let harm = replay_chat(Reason::SeriousHarm, 1, 0, &[b(1, 1, true)]);
    assert_eq!(harm.resolution, Resolution::Removed);
}

#[test]
fn a_small_group_reviews_and_then_dismisses() {
    // Three people: two others can't reach web's 3-vote floor.
    let one = [b(1, 1, true)];
    assert_eq!(
        replay_chat(Reason::Spam, 2, 0, &one).resolution,
        Resolution::UnderReview
    );
    let two = [b(1, 1, true), b(2, 2, true)];
    assert_eq!(
        replay_chat(Reason::Spam, 2, 0, &two).resolution,
        Resolution::Dismissed
    );
    let four = [b(1, 1, true), b(2, 2, true), b(3, 3, true)];
    assert_eq!(
        replay_chat(Reason::Spam, 3, 0, &four).resolution,
        Resolution::Removed
    );
}

#[test]
fn older_items_need_a_larger_share() {
    // Two yes, one no is 66.7%: enough when new, not at a week old (86%).
    let week = 7 * DAY_MICROS;
    let votes = [
        b(week, 1, true),
        b(week + 1, 2, false),
        b(week + 2, 3, true),
    ];
    assert_eq!(
        replay(Reason::Spam, 3, 0, 0, &votes).resolution,
        Resolution::Dismissed
    );
    let fresh = [b(1, 1, true), b(2, 2, false), b(3, 3, true)];
    assert_eq!(
        replay(Reason::Spam, 3, 0, 0, &fresh).resolution,
        Resolution::Removed
    );
}

#[test]
fn votes_never_end_a_public_child_abuse_report() {
    let no: Vec<_> = (2..9).map(|v| b(i64::from(v), v, false)).collect();
    let mut votes = vec![b(1, 1, true)];
    votes.extend(no);
    let out = replay(Reason::ChildAbuse, 8, 0, 0, &votes);
    assert_eq!(out.resolution, Resolution::UnderReview);
    // A second yes in a small audience keeps it open too, and the third removes it.
    let yes = [b(1, 1, true), b(2, 2, true), b(3, 3, true)];
    let two = replay(Reason::ChildAbuse, 3, 0, 0, &yes[..2]);
    assert_eq!(two.resolution, Resolution::UnderReview);
    assert_eq!(
        replay(Reason::ChildAbuse, 3, 0, 0, &yes).resolution,
        Resolution::Removed,
    );
}

#[test]
fn a_private_child_abuse_report_hides_at_once_and_members_decide() {
    let one = [b(1, 1, true)];
    let chat = |votes: &[Ballot<u8>]| replay_chat(Reason::ChildAbuse, 3, 0, votes).resolution;
    assert_eq!(chat(&one), Resolution::Hidden);
    assert_eq!(
        chat(&[b(1, 1, true), b(2, 2, true), b(3, 3, true)]),
        Resolution::Removed
    );
    assert_eq!(
        chat(&[b(1, 1, true), b(2, 2, false), b(3, 3, false)]),
        Resolution::Dismissed
    );
    assert_eq!(
        replay_private(Reason::ChildAbuse, 3, 0, 0, &one).resolution,
        Resolution::Hidden
    );
    assert_eq!(
        replay_private(Reason::SeriousHarm, 8, 0, 0, &one).resolution,
        Resolution::UnderReview
    );
}
