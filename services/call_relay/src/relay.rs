//! One relay: whose passes it takes, how many phones, and who is here.

use std::net::IpAddr;

use crate::{address::is_public_v4, keys::Keys, pass::Passes, table::Table};

/// How many phones at once; each call has two, some with a second network.
#[derive(Clone, Copy, Debug)]
pub struct Limits {
    pub phones: usize,
    /// From one public address: many phones share one on a mobile network, but not a whole relay's.
    pub from_one_address: usize,
}

impl Limits {
    /// Whether one more may come from `ip`, with so many here and so many of them from there.
    pub(crate) fn allow(self, here: usize, ip: IpAddr, from_there: usize) -> bool {
        // A router may put its own address in place of everybody's; that one isn't one person's.
        let one_place = matches!(ip, IpAddr::V4(v4) if is_public_v4(v4));
        here < self.phones && !(one_place && from_there >= self.from_one_address)
    }
}

/// The seed's. Its proxy hides where phones are, so their address says nothing.
impl Default for Limits {
    fn default() -> Self {
        Self {
            phones: 400,
            from_one_address: 400,
        }
    }
}

#[derive(Default)]
pub struct Relay {
    pub passes: Passes,
    pub(crate) limits: Limits,
    pub(crate) table: Table,
}

impl Relay {
    /// A member's own computer (ADR 0209): phones write their passes to its keys, and twenty calls
    /// are as much as a home connection should carry.
    #[must_use]
    pub fn at_home(keys: Keys) -> Self {
        Self {
            passes: Passes::written_to(keys),
            limits: Limits {
                phones: 40,
                from_one_address: 8,
            },
            table: Table::default(),
        }
    }
}

impl std::fmt::Debug for Relay {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "Relay({} phones)", self.table.count())
    }
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use super::*;

    #[test]
    fn one_address_cannot_take_a_whole_home_relay() {
        let home = Relay::at_home(Keys::new().unwrap()).limits;
        let (mobile, router) = (
            "101.180.1.2".parse().unwrap(),
            "192.168.1.1".parse().unwrap(),
        );
        assert!(home.allow(7, mobile, 7));
        assert!(!home.allow(8, mobile, 8));
        assert!(home.allow(8, router, 8), "a router's stands for everybody");
        assert!(!home.allow(40, router, 0));
        assert!(Limits::default().allow(399, mobile, 399));
    }
}
