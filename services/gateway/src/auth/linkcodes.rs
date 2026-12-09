//! Short-lived codes for linking a device (ADR 0145): three words, also shown as a QR code.
//! A signed-out browser asks for a session code and waits; a signed-in device of the account
//! approves it, and the waiting browser collects a session for that account. Any device can
//! also publish its public key under a code, so another device can pair with it (ADR 0024)
//! without typing the key. Codes last five minutes and work once. In memory: a restart drops
//! the codes in flight, and the person asks for a new one.

use std::collections::HashMap;
use std::sync::Mutex;
use std::time::{Duration, Instant};

use rand::Rng;

/// How long a code stays usable.
pub const LIFETIME: Duration = Duration::from_mins(5);

#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Entry {
    /// A signed-out device waiting to be signed in as whoever approves it.
    Session {
        signing_key: Vec<u8>,
        /// "Firefox on Windows": shown to the approving device before it confirms.
        device: String,
        /// Secret the waiting device collects its session with.
        poll: String,
        approved: Option<String>,
    },
    /// A device's public agent key, for pairing.
    Key { agent: String },
}

/// What the approving device sees before confirming.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Peek {
    Session { device: String },
    Key { agent: String },
}

#[derive(Debug, PartialEq, Eq)]
pub enum Collect {
    Pending,
    Ready { signing_key: Vec<u8>, agent: String },
    Gone,
}

#[derive(Debug)]
struct Slot {
    entry: Entry,
    born: Instant,
}

#[derive(Debug)]
pub struct LinkCodes {
    slots: Mutex<HashMap<String, Slot>>,
    lifetime: Duration,
}

impl Default for LinkCodes {
    fn default() -> Self {
        Self::new(LIFETIME)
    }
}

impl LinkCodes {
    #[must_use]
    pub fn new(lifetime: Duration) -> Self {
        Self {
            slots: Mutex::new(HashMap::new()),
            lifetime,
        }
    }

    fn slots(&self) -> std::sync::MutexGuard<'_, HashMap<String, Slot>> {
        let mut slots = self
            .slots
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner);
        let lifetime = self.lifetime;
        slots.retain(|_, s| s.born.elapsed() < lifetime);
        slots
    }

    /// A fresh code for a waiting device; returns (code, poll secret).
    pub fn wait(&self, signing_key: Vec<u8>, device: &str) -> (String, String) {
        let poll = hex_secret();
        let entry = Entry::Session {
            signing_key,
            device: device.chars().take(60).collect(),
            poll: poll.clone(),
            approved: None,
        };
        (self.issue(entry), poll)
    }

    /// A fresh code for a device's public key.
    pub fn publish(&self, agent: &str) -> String {
        self.issue(Entry::Key {
            agent: agent.to_string(),
        })
    }

    fn issue(&self, entry: Entry) -> String {
        let mut slots = self.slots();
        let code = loop {
            let code = random_code();
            if !slots.contains_key(&code) {
                break code;
            }
        };
        slots.insert(
            code.clone(),
            Slot {
                entry,
                born: Instant::now(),
            },
        );
        code
    }

    /// What a typed or scanned code stands for, if it is live and unused.
    pub fn peek(&self, code: &str) -> Option<Peek> {
        let slots = self.slots();
        match &slots.get(&normalize(code))?.entry {
            Entry::Session {
                device,
                approved: None,
                ..
            } => Some(Peek::Session {
                device: device.clone(),
            }),
            Entry::Session { .. } => None,
            Entry::Key { agent } => Some(Peek::Key {
                agent: agent.clone(),
            }),
        }
    }

    /// Sign the waiting device in as `agent`; false if the code is gone, used, or a key.
    pub fn approve(&self, code: &str, agent: &str) -> bool {
        let mut slots = self.slots();
        match slots.get_mut(&normalize(code)).map(|s| &mut s.entry) {
            Some(Entry::Session { approved, .. }) if approved.is_none() => {
                *approved = Some(agent.to_string());
                true
            }
            _ => false,
        }
    }

    /// The waiting device's turn: its session once approved (the code is then spent).
    pub fn collect(&self, poll: &str) -> Collect {
        let mut slots = self.slots();
        let found = slots.iter().find_map(|(code, s)| match &s.entry {
            Entry::Session {
                poll: p,
                approved,
                signing_key,
                ..
            } if p == poll => Some((code.clone(), approved.clone(), signing_key.clone())),
            _ => None,
        });
        match found {
            None => Collect::Gone,
            Some((_, None, _)) => Collect::Pending,
            Some((code, Some(agent), signing_key)) => {
                slots.remove(&code);
                Collect::Ready { signing_key, agent }
            }
        }
    }
}

/// "Fern otter LAMP", "fern-otter-lamp" and "fern · otter · lamp" are one code.
pub fn normalize(code: &str) -> String {
    code.split(|c: char| !c.is_ascii_alphabetic())
        .filter(|w| !w.is_empty())
        .map(str::to_ascii_lowercase)
        .collect::<Vec<_>>()
        .join("-")
}

fn random_code() -> String {
    let mut rng = rand::thread_rng();
    (0..3)
        .map(|_| WORDS[rng.gen_range(0..WORDS.len())])
        .collect::<Vec<_>>()
        .join("-")
}

fn hex_secret() -> String {
    use std::fmt::Write;
    let bytes: [u8; 16] = rand::thread_rng().gen();
    bytes.iter().fold(String::new(), |mut out, b| {
        let _ = write!(out, "{b:02x}");
        out
    })
}

/// 256 short, distinct, easy-to-spell words: 16.7 million codes, guessed at most a few
/// hundred times a day per network (the gateway's rate limit) in five minutes.
const WORDS: [&str; 256] = [
    "acorn", "anchor", "apple", "arch", "arrow", "aspen", "atlas", "badge", "bagel", "bamboo",
    "banjo", "barn", "basil", "beach", "beacon", "bean", "bear", "bee", "bell", "berry", "birch",
    "bison", "blade", "bloom", "boat", "bolt", "bone", "book", "boot", "brick", "bridge", "brook",
    "brush", "bucket", "cabin", "cable", "cactus", "camel", "candle", "canoe", "canyon", "cargo",
    "carrot", "castle", "cedar", "chalk", "cherry", "chess", "cider", "clay", "cliff", "cloud",
    "clover", "coast", "cobalt", "comet", "coral", "cotton", "crane", "creek", "crow", "crown",
    "daisy", "delta", "desert", "dingo", "dock", "dove", "dragon", "drum", "dune", "eagle", "echo",
    "elbow", "elm", "ember", "emu", "fable", "falcon", "feather", "fern", "ferry", "fiddle",
    "field", "fig", "finch", "flame", "flute", "forest", "fossil", "fox", "frog", "frost",
    "garden", "garnet", "gecko", "ginger", "glacier", "globe", "goat", "grape", "gravel", "grove",
    "gull", "harbor", "hawk", "hazel", "heron", "hill", "honey", "horse", "igloo", "island",
    "ivory", "ivy", "jade", "jam", "jar", "jasper", "jelly", "jungle", "kayak", "kelp", "kettle",
    "kite", "kiwi", "koala", "ladder", "lagoon", "lake", "lamp", "lantern", "lark", "lava", "leaf",
    "lemon", "lily", "lime", "linen", "lion", "llama", "lotus", "magnet", "mango", "maple",
    "marble", "meadow", "melon", "mesa", "mint", "mirror", "moon", "moose", "moss", "moth", "mule",
    "nectar", "nest", "nickel", "noodle", "oak", "oasis", "ocean", "olive", "onion", "opal",
    "orbit", "orchid", "otter", "owl", "oyster", "paddle", "palm", "panda", "paper", "parrot",
    "peach", "pearl", "pebble", "pepper", "piano", "pigeon", "pine", "planet", "plum", "pond",
    "poppy", "prism", "puffin", "pumpkin", "quail", "quartz", "quill", "rabbit", "radio", "raft",
    "rain", "raven", "reef", "ribbon", "river", "robin", "rocket", "rose", "ruby", "saddle",
    "sage", "salmon", "sand", "seal", "shell", "silver", "sky", "sloth", "snail", "sparrow",
    "spice", "spoon", "spruce", "star", "stone", "storm", "straw", "sun", "swan", "tango", "tea",
    "thistle", "thunder", "tiger", "timber", "toast", "tomato", "torch", "tulip", "tundra",
    "turtle", "valley", "velvet", "violet", "walnut", "whale", "wheat", "willow", "wind", "wolf",
    "wren", "yak", "zebra", "zinc", "brass", "copper", "flint", "hollow", "meteor", "nutmeg",
];

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn words_are_distinct_and_plain() {
        let mut seen = std::collections::HashSet::new();
        for w in WORDS {
            assert!(w.chars().all(|c| c.is_ascii_lowercase()), "{w}");
            assert!(seen.insert(w), "duplicate {w}");
        }
    }

    #[test]
    fn a_session_code_signs_in_once_after_approval() {
        let codes = LinkCodes::default();
        let (code, poll) = codes.wait(vec![7; 39], "Firefox on Windows");
        assert_eq!(codes.collect(&poll), Collect::Pending);
        let typed = code.replace('-', " · ").to_uppercase();
        assert_eq!(
            codes.peek(&typed),
            Some(Peek::Session {
                device: "Firefox on Windows".into()
            })
        );
        assert!(codes.approve(&typed, "uhCAkMe"));
        assert!(!codes.approve(&code, "uhCAkSomeoneElse"), "one use");
        assert_eq!(
            codes.peek(&code),
            None,
            "approved codes can't be peeked again"
        );
        assert_eq!(
            codes.collect(&poll),
            Collect::Ready {
                signing_key: vec![7; 39],
                agent: "uhCAkMe".into()
            }
        );
        assert_eq!(codes.collect(&poll), Collect::Gone, "spent");
    }

    #[test]
    fn a_key_code_points_at_the_key_and_cannot_be_approved() {
        let codes = LinkCodes::default();
        let code = codes.publish("uhCAkDesk");
        assert_eq!(
            codes.peek(&code),
            Some(Peek::Key {
                agent: "uhCAkDesk".into()
            })
        );
        assert!(!codes.approve(&code, "uhCAkMe"));
    }

    #[test]
    fn codes_expire() {
        let codes = LinkCodes::new(Duration::ZERO);
        let (code, poll) = codes.wait(vec![1; 39], "Phone");
        assert_eq!(codes.peek(&code), None);
        assert!(!codes.approve(&code, "uhCAkMe"));
        assert_eq!(codes.collect(&poll), Collect::Gone);
    }

    #[test]
    fn normalize_ignores_case_and_separators() {
        assert_eq!(normalize(" Fern · OTTER  lamp "), "fern-otter-lamp");
        assert_eq!(normalize("fern-otter-lamp"), "fern-otter-lamp");
    }
}
