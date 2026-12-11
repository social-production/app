//! Hashes written as text. Some entries name a record in a string: a public project's listing
//! names its space in its network seed (`<creator>.space.<charter hash>`). Holochain writes a
//! hash as text as `u` plus the unpadded base64url of its 39 bytes, 53 characters, so a text
//! hash can be swapped in place just like a binary one: same length, valid encoding.

use crate::{Kind, HASH_LEN};

/// A text hash's length: `u` and 52 base64url characters (39 bytes).
pub const TEXT_LEN: usize = 53;

const ALPHABET: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

fn value(c: u8) -> Option<u32> {
    ALPHABET
        .iter()
        .position(|&a| a == c)
        .and_then(|i| u32::try_from(i).ok())
}

/// The hash written at the start of `bytes`, if a text hash of a known kind starts there.
#[must_use]
pub fn decode(bytes: &[u8]) -> Option<Vec<u8>> {
    let text = bytes.get(..TEXT_LEN)?;
    if !text.starts_with(b"uhC") {
        return None;
    }
    let mut out = Vec::with_capacity(HASH_LEN);
    for quad in text[1..].chunks(4) {
        let mut n = 0u32;
        for &c in quad {
            n = (n << 6) | value(c)?;
        }
        let [_, a, b, c] = n.to_be_bytes();
        out.extend_from_slice(&[a, b, c]);
    }
    Kind::of(&out).map(|_| out)
}

/// `hash` (39 bytes) as Holochain writes it as text.
#[must_use]
pub fn encode(hash: &[u8]) -> Vec<u8> {
    let mut out = Vec::with_capacity(TEXT_LEN);
    out.push(b'u');
    for three in hash.chunks(3) {
        let n = three.iter().fold(0u32, |n, &b| (n << 8) | u32::from(b));
        for shift in [18, 12, 6, 0] {
            out.push(ALPHABET[((n >> shift) & 63) as usize]);
        }
    }
    out
}
