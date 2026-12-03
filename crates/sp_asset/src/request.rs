//! Requests to use an asset (ADR 0136): a lend comes back by a fixed date, a use-up doesn't.
//! Projects of every type, public and private events and users request on the same terms.

/// Who is asking.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Requester {
    /// A project or event: its own members vote as well as the managing project's.
    Space,
    /// A person for themselves: only the managing project votes.
    User,
}

impl Requester {
    #[must_use]
    pub fn both_sides_vote(self) -> bool {
        self == Self::Space
    }
}

/// Whether the thing comes back.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Use {
    Lend,
    UseUp,
}

/// A lend's dates: it starts before it ends. A use-up has no return date.
pub fn check_dates(kind: Use, from: i64, until: Option<i64>) -> Result<(), String> {
    match (kind, until) {
        (Use::Lend, Some(until)) if until > from => Ok(()),
        (Use::Lend, _) => Err("a loan needs a return date after it starts".into()),
        (Use::UseUp, None) => Ok(()),
        (Use::UseUp, Some(_)) => Err("used-up things don't come back".into()),
    }
}

/// Two loans of the same thing overlap.
#[must_use]
pub fn overlaps(a: (i64, i64), b: (i64, i64)) -> bool {
    a.0 < b.1 && b.0 < a.1
}

/// How many are free for `want` dates, given the count and the loans already approved.
#[must_use]
pub fn free(count: u32, approved: &[((i64, i64), u32)], want: (i64, i64)) -> u32 {
    let out: u32 = approved
        .iter()
        .filter(|(dates, _)| overlaps(*dates, want))
        .map(|(_, n)| *n)
        .sum();
    count.saturating_sub(out)
}

/// Competing requests for the same thing: the first to pass both votes gets it. `passed` is
/// (request, when both sides passed it), `None` while still voting.
#[must_use]
pub fn winner<Id: Clone>(passed: &[(Id, Option<i64>)]) -> Option<Id> {
    passed
        .iter()
        .filter_map(|(id, at)| at.map(|at| (at, id)))
        .min_by_key(|(at, _)| *at)
        .map(|(_, id)| id.clone())
}

/// Whether a holding body may lend to a place: its jurisdictions are codes like "AU" or
/// "AU-VIC" (ISO 3166), and a country covers its regions.
#[must_use]
pub fn covers(jurisdictions: &[String], place: &str) -> bool {
    jurisdictions.iter().any(|j| {
        place == j
            || (place.len() > j.len()
                && place.starts_with(j.as_str())
                && place[j.len()..].starts_with('-'))
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn dates() {
        assert!(check_dates(Use::Lend, 1, Some(5)).is_ok());
        assert!(check_dates(Use::Lend, 5, Some(5)).is_err());
        assert!(check_dates(Use::Lend, 5, None).is_err());
        assert!(check_dates(Use::UseUp, 5, None).is_ok());
        assert!(check_dates(Use::UseUp, 5, Some(9)).is_err());
    }

    #[test]
    fn availability() {
        assert!(overlaps((1, 5), (4, 8)));
        assert!(!overlaps((1, 5), (5, 8)));
        let approved = [((1, 5), 1), ((6, 9), 2)];
        assert_eq!(free(4, &approved, (2, 3)), 3);
        assert_eq!(free(4, &approved, (4, 7)), 1);
        assert_eq!(free(1, &approved, (2, 7)), 0);
    }

    #[test]
    fn first_to_pass_wins() {
        assert_eq!(
            winner(&[("garden", Some(9)), ("cafe", Some(4)), ("x", None)]),
            Some("cafe")
        );
        assert_eq!(winner::<&str>(&[("a", None)]), None);
        assert!(Requester::Space.both_sides_vote());
        assert!(!Requester::User.both_sides_vote());
    }

    #[test]
    fn jurisdictions() {
        let vic = vec!["AU-VIC".to_string()];
        assert!(covers(&vic, "AU-VIC"));
        assert!(!covers(&vic, "AU-NSW"));
        let au = vec!["AU".to_string()];
        assert!(covers(&au, "AU-WA"));
        assert!(!covers(&au, "AUS"));
        assert!(!covers(&au, "US-OR"));
    }
}
