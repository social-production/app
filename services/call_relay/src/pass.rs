//! Passes: a name and a password that let one call use the relay for a while. The relay keeps no
//! list of them. The name says until when and for which call, and the password proves the
//! relay's own server wrote it.
//!
//! A member's relay (ADR 0209) also takes passes that phones write themselves: `own:<call>:<box>`,
//! where the box holds the password and only this relay can open it. So a phone asks nobody for one,
//! and the relay never learns whose phone it is.

use std::time::{Duration, SystemTime, UNIX_EPOCH};

use base64::{engine::general_purpose::STANDARD, Engine};
use hmac::{Hmac, KeyInit, Mac};
use md5::{Digest, Md5};
use sha1::Sha1;

use crate::keys::Keys;

pub const REALM: &str = "call";
/// A room is what the two people of a call share; longer ones are refused.
const ROOM_MAX: usize = 64;
/// How the name of a pass that a phone wrote starts.
const OWN: &str = "own:";

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Pass {
    pub username: String,
    pub credential: String,
}

/// Writes and checks passes. The secret is made anew with each start, so a restart ends them all.
#[derive(Clone)]
pub struct Passes {
    secret: [u8; 32],
    /// With these, phones may write their own.
    keys: Option<Keys>,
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
            keys: None,
        }
    }
}

impl Passes {
    /// Phones write their own passes to these keys.
    #[must_use]
    pub fn written_to(keys: Keys) -> Self {
        Self {
            keys: Some(keys),
            ..Self::default()
        }
    }

    /// A pass for the call `room`; `None` if that isn't a plain id.
    #[must_use]
    pub fn write(&self, room: &str, lasts: Duration) -> Option<Pass> {
        if !is_room(room) {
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
        if let Some(own) = username.strip_prefix(OWN) {
            let (room, sealed) = own.split_once(':')?;
            let password = self.keys.as_ref()?.open(sealed)?;
            return is_room(room).then(|| Holder::new(room, username, &password));
        }
        let (until, room) = username.split_once(':')?;
        if until.parse::<u64>().ok()? < now() {
            return None;
        }
        Some(Holder::new(room, username, &self.password(username)))
    }

    fn password(&self, username: &str) -> String {
        STANDARD.encode(sign(&self.secret, &[username.as_bytes()]))
    }
}

impl Holder {
    fn new(room: &str, username: &str, password: &str) -> Self {
        let key = Md5::digest(format!("{username}:{REALM}:{password}"));
        Self {
            room: room.to_string(),
            key: key.into(),
        }
    }
}

fn is_room(room: &str) -> bool {
    let plain = |c: char| c.is_ascii_alphanumeric() || c == '-';
    !room.is_empty() && room.len() <= ROOM_MAX && room.chars().all(plain)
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
    #[test]
    fn a_phone_writes_its_own_pass_for_this_relay_only() {
        let keys = Keys::new().unwrap();
        let name = format!("own:abc-1:{}", keys.seal_for_tests("0123456789abcdef"));
        let holder = Passes::written_to(keys).holder(&name).unwrap();
        assert_eq!(holder.room, "abc-1");
        let key = Md5::digest(format!("{name}:{REALM}:0123456789abcdef"));
        assert_eq!(holder.key[..], key[..]);
        // Neither another member's relay nor the seed's takes it.
        let other = Passes::written_to(Keys::new().unwrap());
        assert!(other.holder(&name).is_none());
        assert!(Passes::default().holder(&name).is_none());
    }

    #[test]
    fn what_is_no_pass_opens_nothing() {
        let keys = Keys::new().unwrap();
        let short = keys.seal_for_tests("abc");
        let good = keys.seal_for_tests("0123456789abcdef");
        let passes = Passes::written_to(keys);
        for name in [
            "own:".to_string(),
            "own:abc".into(),
            "own:abc:".into(),
            "own:abc:%%%".into(),
            "own:abc:AAAA".into(),
            format!("own:a b:{good}"),
            format!("own::{good}"),
            format!("own:abc:{short}"),
            format!("own:abc:{}", "A".repeat(4000)),
        ] {
            assert!(passes.holder(&name).is_none(), "{name}");
        }
    }
}
