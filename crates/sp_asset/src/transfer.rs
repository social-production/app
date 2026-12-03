//! Moving an asset's legal holding to another body (ADR 0136). Only an approved body receives
//! assets, and a body's assets move within its jurisdiction: a frozen body's assets leave this
//! way.

use crate::holding::{can_receive, Standing};

impl Standing {
    /// The label readers show (`get_holding`'s `standing`).
    #[must_use]
    pub fn parse(label: &str) -> Option<Self> {
        match label {
            "pending" => Some(Self::Pending),
            "approved" => Some(Self::Approved),
            // Readers show when it ends separately; it still counts as approved.
            "grace" => Some(Self::Grace { ends: 0 }),
            "frozen" => Some(Self::Frozen),
            _ => None,
        }
    }
}

/// Whether two bodies share a jurisdiction: the same code, or a country and one of its
/// subdivisions ("AU" and "AU-VIC").
#[must_use]
pub fn shared(a: &[String], b: &[String]) -> bool {
    let country = |code: &str| code.split('-').next().unwrap_or(code).to_string();
    a.iter().any(|x| {
        b.iter().any(|y| {
            x == y
                || (x == &country(y) && !x.contains('-'))
                || (y == &country(x) && !y.contains('-'))
        })
    })
}

/// A body as a transfer sees it: its jurisdictions and standing.
pub type Body<'a> = (&'a [String], Standing);

/// Whether an asset may move from `from` (its holder now, if this node can read it) to `to`.
pub fn check(from: Option<Body>, to: Option<Body>) -> Result<(), String> {
    let Some((to_places, to_standing)) = to else {
        return Err("that holding body isn't listed".into());
    };
    if !can_receive(to_standing) {
        return Err("only an approved holding body receives assets".into());
    }
    match from {
        Some((places, _)) if !shared(places, to_places) => {
            Err("assets move to a body in the same jurisdiction".into())
        }
        _ => Ok(()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn places(codes: &[&str]) -> Vec<String> {
        codes.iter().map(|c| (*c).to_string()).collect()
    }

    #[test]
    fn jurisdictions_are_shared_by_code_or_country() {
        assert!(shared(&places(&["AU-VIC"]), &places(&["AU"])));
        assert!(shared(&places(&["AU"]), &places(&["NZ", "AU-NSW"])));
        assert!(shared(&places(&["US-OR"]), &places(&["US-OR"])));
        assert!(!shared(&places(&["AU-VIC"]), &places(&["AU-NSW"])));
        assert!(!shared(&places(&["AU"]), &places(&["NZ"])));
    }

    #[test]
    fn a_frozen_body_moves_its_assets_to_an_approved_one_nearby() {
        let vic = places(&["AU-VIC"]);
        let au = places(&["AU"]);
        let nz = places(&["NZ"]);
        let frozen = Some((vic.as_slice(), Standing::Frozen));
        assert!(check(frozen, Some((&au, Standing::Approved))).is_ok());
        assert!(check(frozen, Some((&nz, Standing::Approved))).is_err());
        assert!(check(frozen, Some((&au, Standing::Pending))).is_err());
        assert!(check(frozen, Some((&au, Standing::Frozen))).is_err());
        assert!(check(frozen, None).is_err());
        // A holder this node can't read yet: only the receiving body is checked.
        assert!(check(None, Some((&nz, Standing::Approved))).is_ok());
    }

    #[test]
    fn standings_parse_from_their_labels() {
        assert_eq!(Standing::parse("frozen"), Some(Standing::Frozen));
        assert_eq!(Standing::parse("other"), None);
    }
}
