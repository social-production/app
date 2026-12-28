//! The messages (RFC 8489 and 8656): reading one, and writing an answer.

use std::net::{IpAddr, Ipv4Addr, SocketAddr};

use subtle::ConstantTimeEq;

use crate::pass::sign;

const COOKIE: u32 = 0x2112_A442;
pub const HEADER: usize = 20;

pub mod method {
    pub const BINDING: u16 = 0x001;
    pub const ALLOCATE: u16 = 0x003;
    pub const REFRESH: u16 = 0x004;
    pub const SEND: u16 = 0x006;
    pub const DATA: u16 = 0x007;
    pub const PERMISSION: u16 = 0x008;
    pub const CHANNEL: u16 = 0x009;
}

pub mod attr {
    pub const USERNAME: u16 = 0x0006;
    pub const INTEGRITY: u16 = 0x0008;
    pub const ERROR: u16 = 0x0009;
    pub const CHANNEL: u16 = 0x000C;
    pub const LIFETIME: u16 = 0x000D;
    pub const PEER: u16 = 0x0012;
    pub const DATA: u16 = 0x0013;
    pub const REALM: u16 = 0x0014;
    pub const NONCE: u16 = 0x0015;
    pub const RELAYED: u16 = 0x0016;
    pub const TRANSPORT: u16 = 0x0019;
    pub const MAPPED: u16 = 0x0020;
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Class {
    Request,
    Indication,
    Success,
    Error,
}

/// A message as it came in.
pub struct Message<'a> {
    bytes: &'a [u8],
    pub method: u16,
    pub class: Class,
}

impl<'a> Message<'a> {
    pub fn read(bytes: &'a [u8]) -> Option<Self> {
        let kind = u16_at(bytes, 0)?;
        let length = usize::from(u16_at(bytes, 2)?);
        let cookie = bytes.get(4..8)? == COOKIE.to_be_bytes();
        if kind & 0xC000 != 0 || bytes.len() != HEADER + length || !cookie {
            return None;
        }
        let class = match kind & 0x0110 {
            0x0000 => Class::Request,
            0x0010 => Class::Indication,
            0x0100 => Class::Success,
            _ => Class::Error,
        };
        let method = (kind & 0x000F) | ((kind & 0x00E0) >> 1) | ((kind & 0x3E00) >> 2);
        Some(Self {
            bytes,
            method,
            class,
        })
    }

    /// Where each attribute starts, its type and its value.
    fn attributes(&self) -> impl Iterator<Item = (usize, u16, &'a [u8])> {
        let bytes = self.bytes;
        let mut at = HEADER;
        std::iter::from_fn(move || {
            let kind = u16_at(bytes, at)?;
            let length = usize::from(u16_at(bytes, at + 2)?);
            let value = bytes.get(at + 4..at + 4 + length)?;
            let start = at;
            at += 4 + length.next_multiple_of(4);
            Some((start, kind, value))
        })
    }

    pub fn get(&self, kind: u16) -> Option<&'a [u8]> {
        self.attributes().find(|a| a.1 == kind).map(|a| a.2)
    }

    pub fn text(&self, kind: u16) -> Option<&'a str> {
        std::str::from_utf8(self.get(kind)?).ok()
    }

    pub fn number(&self, kind: u16) -> Option<u32> {
        Some(u32::from_be_bytes(self.get(kind)?.try_into().ok()?))
    }

    /// Every peer address in it (IPv4; the relay's own are).
    pub fn peers(&self) -> impl Iterator<Item = SocketAddr> + use<'a> {
        let values: Vec<_> = self.attributes().filter(|a| a.1 == attr::PEER).collect();
        values.into_iter().filter_map(|(_, _, v)| read_address(v))
    }

    /// Whether it is signed with `key`, up to where the signature stands.
    pub fn signed_with(&self, key: &[u8]) -> bool {
        let Some((at, _, given)) = self.attributes().find(|a| a.1 == attr::INTEGRITY) else {
            return false;
        };
        let Ok(length) = u16::try_from(at + 24 - HEADER) else {
            return false;
        };
        let (Some(kind), Some(rest)) = (self.bytes.get(..2), self.bytes.get(4..at)) else {
            return false;
        };
        let right = sign(key, &[kind, &length.to_be_bytes(), rest]);
        bool::from(right.ct_eq(given))
    }

    /// An answer to this one.
    pub fn answer(&self, class: Class) -> Writer {
        let mut writer = Writer::new(self.method, class);
        if let Some(id) = self.bytes.get(8..HEADER) {
            writer.0[8..HEADER].copy_from_slice(id);
        }
        writer
    }

    pub fn refuse(&self, code: u16, reason: &str) -> Writer {
        let [_, class, number, ..] = [0, code / 100, code % 100];
        let mut value = vec![0, 0];
        value.extend([class, number].map(|n| u8::try_from(n).unwrap_or(0)));
        value.extend(reason.as_bytes());
        self.answer(Class::Error).with(attr::ERROR, &value)
    }
}

/// A message being written.
pub struct Writer(Vec<u8>);

impl Writer {
    pub fn new(method: u16, class: Class) -> Self {
        let class = match class {
            Class::Request => 0x0000,
            Class::Indication => 0x0010,
            Class::Success => 0x0100,
            Class::Error => 0x0110,
        };
        let kind = (method & 0x000F) | ((method & 0x0070) << 1) | ((method & 0x0F80) << 2) | class;
        let mut bytes = Vec::with_capacity(128);
        bytes.extend(kind.to_be_bytes());
        bytes.extend([0, 0]);
        bytes.extend(COOKIE.to_be_bytes());
        bytes.extend(rand::random::<[u8; 12]>());
        Self(bytes)
    }

    #[must_use]
    pub fn with(mut self, kind: u16, value: &[u8]) -> Self {
        let Ok(length) = u16::try_from(value.len()) else {
            return self;
        };
        self.0.extend(kind.to_be_bytes());
        self.0.extend(length.to_be_bytes());
        self.0.extend(value);
        self.0.resize(self.0.len().next_multiple_of(4), 0);
        self
    }

    #[must_use]
    pub fn address(self, kind: u16, address: SocketAddr) -> Self {
        let mut value = vec![0, 1];
        value.extend((address.port() ^ 0x2112).to_be_bytes());
        let ip = match address.ip() {
            IpAddr::V4(ip) => ip,
            // Only told back to the phone, which doesn't need it behind a relay.
            IpAddr::V6(_) => Ipv4Addr::UNSPECIFIED,
        };
        value.extend((ip.to_bits() ^ COOKIE).to_be_bytes());
        self.with(kind, &value)
    }

    pub fn done(mut self) -> Vec<u8> {
        self.set_length(0);
        self.0
    }

    pub fn signed(mut self, key: &[u8]) -> Vec<u8> {
        self.set_length(24);
        let signature = sign(key, &[&self.0]);
        self.with(attr::INTEGRITY, &signature).done()
    }

    fn set_length(&mut self, more: usize) {
        let length = u16::try_from(self.0.len() - HEADER + more).unwrap_or(0);
        self.0[2..4].copy_from_slice(&length.to_be_bytes());
    }
}

fn read_address(value: &[u8]) -> Option<SocketAddr> {
    if value.get(1) != Some(&1) {
        return None;
    }
    let port = u16_at(value, 2)? ^ 0x2112;
    let ip = u32::from_be_bytes(value.get(4..8)?.try_into().ok()?) ^ COOKIE;
    Some(SocketAddr::from((Ipv4Addr::from_bits(ip), port)))
}

pub fn u16_at(bytes: &[u8], at: usize) -> Option<u16> {
    Some(u16::from_be_bytes(bytes.get(at..at + 2)?.try_into().ok()?))
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use super::*;

    #[test]
    fn what_is_written_can_be_read_and_a_changed_byte_shows() {
        let peer = SocketAddr::from(([192, 0, 2, 1], 40000));
        let mut bytes = Writer::new(method::PERMISSION, Class::Request)
            .with(attr::USERNAME, b"abc")
            .address(attr::PEER, peer)
            .signed(b"key");
        let message = Message::read(&bytes).unwrap();
        assert_eq!(
            (message.method, message.class),
            (method::PERMISSION, Class::Request)
        );
        assert_eq!(message.text(attr::USERNAME), Some("abc"));
        assert_eq!(message.peers().collect::<Vec<_>>(), [peer]);
        assert!(message.signed_with(b"key"));
        assert!(!message.signed_with(b"other"));
        bytes[HEADER + 5] ^= 1;
        assert!(!Message::read(&bytes).unwrap().signed_with(b"key"));
    }

    #[test]
    fn anything_at_all_can_be_read_without_a_crash() {
        for length in 0..200 {
            for _ in 0..50 {
                let mut bytes: Vec<u8> = (0..length).map(|_| rand::random()).collect();
                if length >= HEADER {
                    bytes[0] &= 0x3F;
                    bytes[2..4]
                        .copy_from_slice(&u16::try_from(length - HEADER).unwrap().to_be_bytes());
                    bytes[4..8].copy_from_slice(&COOKIE.to_be_bytes());
                }
                if let Some(message) = Message::read(&bytes) {
                    let _ = (message.peers().count(), message.signed_with(b"key"));
                    let _ = message.refuse(401, "no").done();
                }
            }
        }
    }
}
