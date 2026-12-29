//! Passes: a name and a password that let one call use the relay for a while. The relay keeps no
//! list of them. The name says until when and for which call, and the password proves the
//! relay's own server wrote it.

use std::time::{Duration, SystemTime, UNIX_EPOCH};

use base64::{engine::general_purpose::STANDARD, Engine};
use hmac::{Hmac, KeyInit, Mac};
use md5::{Digest, Md5};
use sha1::Sha1;

pub const REALM: &str = "call";
/// A room is what the two people of a call share; longer ones are refused.
const ROOM_MAX: usize = 64;

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Pass {
    pub username: String,
    pub credential: String,
}

/// Writes and checks passes. The secret is made anew with each start, so a restart ends them all.
#[derive(Clone)]
pub struct Passes {
    secret: [u8; 32],
}

impl std::fmt::Debug for Passes {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str("Passes")
    }
}

/// What a good name says.
pub struct Holder {
    pub room: String,
    /// The key the messages are signed with (RFC 8489 §9.2.2).
    pub key: [u8; 16],
}

impl Default for Passes {
    fn default() -> Self {
        Self {
            secret: rand::random(),
        }
    }
}

impl Passes {
    /// A pass for the call `room`; `None` if that isn't a plain id.
    #[must_use]
    pub fn write(&self, room: &str, lasts: Duration) -> Option<Pass> {
        let plain = |c: char| c.is_ascii_alphanumeric() || c == '-';
        if room.is_empty() || room.len() > ROOM_MAX || !room.chars().all(plain) {
            return None;
        }
        let username = format!("{}:{room}", now() + lasts.as_secs());
        let credential = self.password(&username);
        Some(Pass {
            username,
            credential,
        })
    }

    pub(crate) fn holder(&self, username: &str) -> Option<Holder> {
        let (until, room) = username.split_once(':')?;
        if until.parse::<u64>().ok()? < now() {
            return None;
        }
        let password = self.password(username);
        let key = Md5::digest(format!("{username}:{REALM}:{password}"));
        Some(Holder {
            room: room.to_string(),
            key: key.into(),
        })
    }

    fn password(&self, username: &str) -> String {
        STANDARD.encode(sign(&self.secret, &[username.as_bytes()]))
    }
}

/// HMAC-SHA1, as TURN wants it.
pub fn sign(key: &[u8], parts: &[&[u8]]) -> [u8; 20] {
    // An HMAC takes a key of any length, so this can't fail.
    let Ok(mut mac) = Hmac::<Sha1>::new_from_slice(key) else {
        return [0; 20];
    };
    for part in parts {
        mac.update(part);
    }
    mac.finalize().into_bytes().into()
}

fn now() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(0, |d| d.as_secs())
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use super::*;

    #[test]
    fn only_this_relays_passes_open_it_and_only_until_they_end() {
        let passes = Passes::default();
        let pass = passes.write("abc-1", Duration::from_mins(1)).unwrap();
        let holder = passes.holder(&pass.username).unwrap();
        assert_eq!(holder.room, "abc-1");
        let other = Passes::default().holder(&pass.username).unwrap();
        assert_ne!(holder.key, other.key, "another relay's key differs");
        assert!(passes.holder("1:abc-1").is_none(), "long over");
        assert!(passes.holder("abc").is_none());
    }

    #[test]
    fn a_room_is_a_plain_id() {
        let passes = Passes::default();
        for room in ["", "a:b", "a b", &"a".repeat(65)] {
            assert!(passes.write(room, Duration::from_mins(1)).is_none());
        }
    }
}
