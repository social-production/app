//! Child abuse material (ADR 0184): one moderator alone removes a reported item, and more than
//! half of the moderators put it back. Nothing is stored as a state: every reader judges the same
//! records in time order (`judge`). Pure: no HDK, no I/O.

mod judge;

pub use judge::{judge, settled, Removal, Settled, Verdict, Vote};

/// What can be removed, for the public list: "mara_k removed a post".
pub const KINDS: &[&str] = &[
    "project", "event", "request", "thread", "post", "comment", "message",
];

/// Yes votes a seat needs before it gives this power (founders have it from the start). A
/// volunteer is seated without votes while nobody votes; three different people having said yes
/// is the least that can't be one person and a friend. The same floor as a members' removal.
pub const SEAT_VOTES: usize = 3;

/// The most votes a removal cites as its proof of a seat.
pub const SEAT_VOTES_MAX: usize = 10;

/// A put-back vote's tag: one byte.
pub const PUT_BACK: u8 = 1;
pub const KEEP_REMOVED: u8 = 0;

#[must_use]
pub fn is_kind(kind: &str) -> bool {
    KINDS.contains(&kind)
}

#[must_use]
pub fn is_vote_tag(tag: &[u8]) -> bool {
    matches!(tag, [PUT_BACK | KEEP_REMOVED])
}

/// Enough different people said yes, for validators, who can't count the no votes.
///
/// # Errors
/// Fewer than [`SEAT_VOTES`], more than [`SEAT_VOTES_MAX`], or someone named twice.
pub fn check_seat_votes<A: Ord>(voters: &[A]) -> Result<(), String> {
    let distinct: std::collections::BTreeSet<&A> = voters.iter().collect();
    if distinct.len() != voters.len() {
        return Err("each vote for a seat is by someone else".into());
    }
    if voters.len() < SEAT_VOTES || voters.len() > SEAT_VOTES_MAX {
        return Err(format!(
            "a moderator removes something only once {SEAT_VOTES} people voted for them"
        ));
    }
    Ok(())
}

/// More than half of the moderators who may remove things.
#[must_use]
pub fn majority(yes: usize, eligible: usize) -> bool {
    yes * 2 > eligible
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_seat_needs_three_different_people() {
        assert!(check_seat_votes(&[1, 2, 3]).is_ok());
        assert!(check_seat_votes(&[1, 2]).is_err());
        assert!(check_seat_votes(&[1, 2, 2]).is_err());
        assert!(check_seat_votes::<u8>(&[]).is_err());
        assert!(check_seat_votes(&(0..11).collect::<Vec<_>>()).is_err());
    }

    #[test]
    fn more_than_half() {
        assert!(majority(1, 1));
        assert!(!majority(1, 2));
        assert!(majority(2, 2));
        assert!(majority(2, 3));
        assert!(!majority(2, 4));
        assert!(majority(3, 5));
        assert!(!majority(0, 0));
    }

    #[test]
    fn tags_and_kinds() {
        assert!(is_vote_tag(&[PUT_BACK]) && is_vote_tag(&[KEEP_REMOVED]));
        assert!(!is_vote_tag(&[]) && !is_vote_tag(&[2]) && !is_vote_tag(&[1, 1]));
        assert!(is_kind("post") && !is_kind("person"));
    }
}
