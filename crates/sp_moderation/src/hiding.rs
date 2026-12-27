//! When child abuse reports hide an item before a moderator acts, and in private places, where no
//! moderator can look (ADR 0184, the owner's answer of 26 Dec 2026). Hiding isn't removing: it ends
//! when the votes no longer hold it up, or when moderators say it isn't child abuse.

/// At least this share of those who answered must say yes; a report is its writer's yes.
pub const HIDE_SHARE: u32 = 66;

/// Anybody with an account can vote in public, so a public place never counts as one with a single
/// voter, however few people were there lately: one account alone can't hide a public item.
pub const PUBLIC_VOTERS_MIN: u32 = 2;

/// How many people have to report an item, or agree with its report, before it is hidden. `voters`
/// is how many can vote there, without the author.
#[must_use]
pub const fn reports_to_hide(voters: u32) -> u32 {
    match voters {
        0..=1 => 1,
        2..=10 => 2,
        11..=100 => 3,
        101..=1000 => 4,
        _ => 5,
    }
}

/// Whether `yes` against `no`, everyone's latest answer, hides it.
#[must_use]
pub fn hides(needed: u32, yes: u32, no: u32) -> bool {
    yes >= needed
        && 100 * u64::from(yes) >= u64::from(HIDE_SHARE) * (u64::from(yes) + u64::from(no))
}

/// Who a report is measured against.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct People {
    /// The audience web's numbers are sized from (`audience`), with its floor.
    pub audience: u32,
    /// Those who can vote there, without the author (`reports_to_hide`).
    pub voters: u32,
}

impl From<u32> for People {
    fn from(n: u32) -> Self {
        Self {
            audience: n,
            voters: n,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_table_at_each_edge() {
        let edges = [
            (0, 1),
            (1, 1),
            (2, 2),
            (10, 2),
            (11, 3),
            (100, 3),
            (101, 4),
            (1000, 4),
            (1001, 5),
            (u32::MAX, 5),
        ];
        for (voters, needed) in edges {
            assert_eq!(reports_to_hide(voters), needed, "{voters} people");
        }
        assert_eq!(reports_to_hide(PUBLIC_VOTERS_MIN), 2);
    }

    #[test]
    fn enough_reports_and_66_percent() {
        assert!(!hides(2, 1, 0));
        assert!(hides(2, 2, 0));
        assert!(hides(2, 2, 1)); // 66.7%
        assert!(!hides(2, 2, 2));
        assert!(!hides(3, 2, 0));
        assert!(hides(5, 66, 34)); // exactly 66%
        assert!(!hides(5, 65, 35));
        assert!(!hides(1, 0, 0));
        assert!(!hides(5, u32::MAX / 2, u32::MAX));
    }
}
