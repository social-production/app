//! Which addresses are on the open internet. A relay must not be able to send people's phones into
//! their own home network, nor the seed's reach test into its own.

use std::net::Ipv4Addr;

/// Not this machine, a private network or a reserved range.
#[must_use]
pub fn is_public_v4(ip: Ipv4Addr) -> bool {
    let [a, b, c, _] = ip.octets();
    let reserved = a == 0
        || a >= 224
        || (a == 100 && (64..128).contains(&b))
        || (a == 192 && b == 0 && (c == 0 || c == 2))
        || (a == 198 && (b == 18 || b == 19 || (b == 51 && c == 100)))
        || (a == 203 && b == 0 && c == 113);
    !(reserved || ip.is_private() || ip.is_loopback() || ip.is_link_local())
}
