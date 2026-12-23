//! Short-lived codes for adding a device (ADR 0145, 0175): three words, also shown as a QR code.
//! A signed-out browser or app asks for one and waits; a signed-in device of the account approves
//! it, and the waiting one collects what it needs to act for that account. Codes last five minutes
//! and work once. In memory: a restart drops the codes in flight, and the person asks for a new one.

use std::collections::HashMap;
use std::sync::Mutex;
use std::time::{Duration, Instant};

use rand::Rng;

/// How long a code stays usable.
pub const LIFETIME: Duration = Duration::from_mins(5);

/// Who waits under a code.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Waiting {
    /// A browser, by its signing key: this server opens a session for it.
    Browser(Vec<u8>),
    /// An app, by the key it will write with: it joins the network itself.
    App(String),
}

/// What the signed-in device sent for it.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct Approval {
    /// Set for a browser: whose session it gets.
    pub person: String,
    /// The proof the new device joins with; empty when this server already hosts the account.
    pub joining: Vec<u8>,
    /// The letterbox's key, sealed to the new device.
    pub letterbox: Vec<u8>,
}

#[derive(Debug)]
struct Entry {
    waiting: Waiting,
    /// "Firefox on Windows": shown to the approving device before it confirms.
    device: String,
    /// Secret the waiting device collects with.
    poll: String,
    approved: Option<Approval>,
}

#[derive(Debug, PartialEq, Eq)]
pub enum Collect {
    Pending,
    Ready(Waiting, Approval),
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
    pub fn wait(&self, waiting: Waiting, device: &str) -> (String, String) {
        let poll = hex_secret();
        let entry = Entry {
            waiting,
            device: device.chars().take(60).collect(),
            poll: poll.clone(),
            approved: None,
        };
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
        (code, poll)
    }

    /// Who waits under a typed or scanned code, and its name, if it is live and unused.
    pub fn peek(&self, code: &str) -> Option<(Waiting, String)> {
        let slots = self.slots();
        let entry = &slots.get(&normalize(code))?.entry;
        entry
            .approved
            .is_none()
            .then(|| (entry.waiting.clone(), entry.device.clone()))
    }

    /// Let the waiting device in; false if the code is gone or used.
    pub fn approve(&self, code: &str, approval: Approval) -> bool {
        let mut slots = self.slots();
        match slots.get_mut(&normalize(code)).map(|s| &mut s.entry) {
            Some(entry) if entry.approved.is_none() => {
                entry.approved = Some(approval);
                true
            }
            _ => false,
        }
    }

    /// The waiting device's turn: what it was sent, once approved (the code is then spent).
    pub fn collect(&self, poll: &str) -> Collect {
        let mut slots = self.slots();
        let Some(code) = slots
            .iter()
            .find_map(|(code, s)| (s.entry.poll == poll).then(|| code.clone()))
        else {
            return Collect::Gone;
        };
        if slots.get(&code).is_some_and(|s| s.entry.approved.is_none()) {
            return Collect::Pending;
        }
        match slots.remove(&code).map(|s| s.entry) {
            Some(Entry {
                waiting,
                approved: Some(approval),
                ..
            }) => Collect::Ready(waiting, approval),
            _ => Collect::Gone,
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

    fn approval(person: &str) -> Approval {
        Approval {
            person: person.into(),
            ..Approval::default()
        }
    }

    #[test]
    fn a_code_lets_one_device_in_once_after_approval() {
        let codes = LinkCodes::default();
        let waiting = Waiting::Browser(vec![7; 39]);
        let (code, poll) = codes.wait(waiting.clone(), "Firefox on Windows");
        assert_eq!(codes.collect(&poll), Collect::Pending);
        let typed = code.replace('-', " · ").to_uppercase();
        assert_eq!(
            codes.peek(&typed),
            Some((waiting.clone(), "Firefox on Windows".into()))
        );
        assert!(codes.approve(&typed, approval("me")));
        assert!(!codes.approve(&code, approval("someone else")), "one use");
        assert_eq!(codes.peek(&code), None, "approved codes can't be peeked");
        assert_eq!(
            codes.collect(&poll),
            Collect::Ready(waiting, approval("me"))
        );
        assert_eq!(codes.collect(&poll), Collect::Gone, "spent");
    }

    #[test]
    fn codes_expire() {
        let codes = LinkCodes::new(Duration::ZERO);
        let (code, poll) = codes.wait(Waiting::App("uhCAkPhone".into()), "Phone");
        assert_eq!(codes.peek(&code), None);
        assert!(!codes.approve(&code, approval("me")));
        assert_eq!(codes.collect(&poll), Collect::Gone);
    }

    #[test]
    fn normalize_ignores_case_and_separators() {
        assert_eq!(normalize(" Fern · OTTER  lamp "), "fern-otter-lamp");
        assert_eq!(normalize("fern-otter-lamp"), "fern-otter-lamp");
    }
}
