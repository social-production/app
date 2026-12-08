//! Asset holding (ADR 0136): holding bodies legally hold assets, asset management projects look
//! after them, and funds raise the exact quoted price of one item. Pure rules, no HDK.

pub mod approval;
pub mod fund;
pub mod holding;
pub mod loan;
pub mod refund;
pub mod request;
pub mod transfer;

/// Longest item, asset or holding body name.
pub const NAME_MAX: usize = 120;
/// Longest unit for a quantity ("kg", "lengths", "punnets").
pub const UNIT_MAX: usize = 24;
/// The share of support (basis points) a holding body needs to stay approved, as for every
/// other network decision.
pub const APPROVAL_BASIS_POINTS: u32 = 6_600;

/// A name: trimmed, not empty, at most [`NAME_MAX`] characters.
pub fn check_name(name: &str) -> Result<(), String> {
    let trimmed = name.trim();
    if trimmed.is_empty() {
        return Err("a name is required".into());
    }
    if trimmed.chars().count() > NAME_MAX {
        return Err(format!("a name is at most {NAME_MAX} characters"));
    }
    Ok(())
}

/// How an asset is counted: tools one by one, materials by quantity and unit, spaces booked.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Counting {
    Each,
    Quantity,
    Booked,
}

impl Counting {
    #[must_use]
    pub fn parse(id: &str) -> Option<Self> {
        match id {
            "each" => Some(Self::Each),
            "quantity" => Some(Self::Quantity),
            "booked" => Some(Self::Booked),
            _ => None,
        }
    }
}

/// An asset's unit: none when counted one by one or booked, required (and short) for a quantity.
pub fn check_unit(counting: Counting, unit: Option<&str>) -> Result<(), String> {
    match (counting, unit.map(str::trim)) {
        (Counting::Quantity, Some(u)) if !u.is_empty() && u.chars().count() <= UNIT_MAX => Ok(()),
        (Counting::Quantity, _) => Err(format!(
            "a quantity needs a unit of at most {UNIT_MAX} characters"
        )),
        (_, None) => Ok(()),
        (_, Some(_)) => Err("only quantities have a unit".into()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn names_and_units() {
        assert!(check_name("  Circular saw ").is_ok());
        assert!(check_name("   ").is_err());
        assert!(check_name(&"x".repeat(NAME_MAX + 1)).is_err());
        assert!(check_unit(Counting::Quantity, Some("kg")).is_ok());
        assert!(check_unit(Counting::Quantity, None).is_err());
        assert!(check_unit(Counting::Each, None).is_ok());
        assert!(check_unit(Counting::Booked, Some("m²")).is_err());
        assert_eq!(Counting::parse("each"), Some(Counting::Each));
        assert_eq!(Counting::parse("other"), None);
    }
}
