//! The keys of a member's relay (ADR 0209). Phones seal a password to the public one, which the relay
//! announces; the secret one stays on its computer.

use base64::{engine::general_purpose::STANDARD, Engine};
use sodoken::crypto_box::{
    xsalsa_keypair, xsalsa_seal_open, XSALSA_PUBLICKEYBYTES, XSALSA_SEALBYTES,
    XSALSA_SECRETKEYBYTES,
};

/// A password is this long: long enough not to be guessed.
const PASSWORD: std::ops::RangeInclusive<usize> = 16..=64;

#[derive(Clone)]
pub struct Keys {
    public: [u8; XSALSA_PUBLICKEYBYTES],
    secret: [u8; XSALSA_SECRETKEYBYTES],
}

impl std::fmt::Debug for Keys {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "Keys({})", self.public())
    }
}

impl Keys {
    /// New ones; `None` if the system gives no randomness.
    #[must_use]
    pub fn new() -> Option<Self> {
        let mut keys = Self {
            public: [0; XSALSA_PUBLICKEYBYTES],
            secret: [0; XSALSA_SECRETKEYBYTES],
        };
        xsalsa_keypair(&mut keys.public, &mut keys.secret).ok()?;
        Some(keys)
    }

    /// The public one, for the relay's note.
    #[must_use]
    pub fn public(&self) -> String {
        STANDARD.encode(self.public)
    }

    /// Both, to keep on this computer.
    #[must_use]
    pub fn to_text(&self) -> String {
        STANDARD.encode([self.public, self.secret].concat())
    }

    #[must_use]
    pub fn from_text(text: &str) -> Option<Self> {
        let both = STANDARD.decode(text).ok()?;
        let (public, secret) = both.split_at_checked(XSALSA_PUBLICKEYBYTES)?;
        Some(Self {
            public: public.try_into().ok()?,
            secret: secret.try_into().ok()?,
        })
    }

    /// The password a phone sealed for this relay.
    pub(crate) fn open(&self, sealed: &str) -> Option<String> {
        let sealed = STANDARD.decode(sealed).ok()?;
        let length = sealed.len().checked_sub(XSALSA_SEALBYTES)?;
        if !PASSWORD.contains(&length) {
            return None;
        }
        let mut password = vec![0; length];
        xsalsa_seal_open(&mut password, &sealed, &self.public, &self.secret).ok()?;
        String::from_utf8(password).ok()
    }

    #[cfg(test)]
    #[allow(clippy::unwrap_used)]
    pub(crate) fn seal_for_tests(&self, password: &str) -> String {
        let mut sealed = vec![0; password.len() + XSALSA_SEALBYTES];
        sodoken::crypto_box::xsalsa_seal(&mut sealed, password.as_bytes(), &self.public).unwrap();
        STANDARD.encode(sealed)
    }
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use super::*;

    #[test]
    fn kept_keys_are_the_same_keys() {
        let keys = Keys::new().unwrap();
        let sealed = keys.seal_for_tests("0123456789abcdef");
        let kept = Keys::from_text(&keys.to_text()).unwrap();
        assert_eq!(kept.public(), keys.public());
        assert_eq!(kept.open(&sealed).unwrap(), "0123456789abcdef");
        assert!(Keys::from_text("").is_none());
        assert!(Keys::from_text(&keys.public()).is_none());
        assert!(!format!("{keys:?}").contains(&keys.to_text()));
    }
}
