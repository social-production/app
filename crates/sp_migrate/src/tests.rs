use super::{location, swaps, HashMapping, Kind};

fn hash(prefix: [u8; 3], fill: u8) -> Vec<u8> {
    let core = [fill; 32];
    [&prefix[..], &core, &location(&core)].concat()
}

const ACTION: [u8; 3] = [0x84, 0x29, 0x24];
const ENTRY: [u8; 3] = [0x84, 0x21, 0x24];
const AGENT: [u8; 3] = [0x84, 0x20, 0x24];
const DNA: [u8; 3] = [0x84, 0x2d, 0x24];

/// A MessagePack-like entry: a text field, a `bin 8` hash, an agent, another hash.
fn entry(first: &[u8], agent: &[u8], second: &[u8]) -> Vec<u8> {
    let mut e = vec![0x93, 0xa3, b'h', b'i', b'!', 0xc4, 39];
    e.extend_from_slice(first);
    e.extend_from_slice(&[0xc4, 39]);
    e.extend_from_slice(agent);
    e.extend_from_slice(&[0xc4, 39]);
    e.extend_from_slice(second);
    e
}

#[test]
fn kinds_come_from_the_prefix() {
    assert_eq!(Kind::of(&hash(ACTION, 1)), Some(Kind::Action));
    assert_eq!(Kind::of(&hash(AGENT, 1)), Some(Kind::Agent));
    assert_eq!(Kind::of(b"plain text"), None);
    assert!(!Kind::Agent.changes());
    assert!(!Kind::Entry.changes());
    assert!(Kind::Action.changes());
}

#[test]
fn known_hashes_swap_in_place_and_agents_stay() {
    let (old, new) = (hash(ACTION, 1), hash(ACTION, 2));
    let me = hash(AGENT, 9);
    let mut map = HashMapping::new();
    assert!(map.insert(&old, &new));
    let swapped = map.swap(&entry(&old, &me, &old));
    assert_eq!(swapped.bytes, entry(&new, &me, &new));
    assert!(swapped.waiting.is_empty());
}

#[test]
fn unknown_actions_wait_once_each() {
    let (a, b) = (hash(ACTION, 1), hash(ACTION, 3));
    let me = hash(AGENT, 9);
    let mut map = HashMapping::new();
    map.insert(&a, &hash(ACTION, 2));
    let swapped = map.swap(&entry(&b, &me, &b));
    assert_eq!(swapped.waiting, vec![b.clone()]);
    assert_eq!(swapped.bytes, entry(&b, &me, &b));
}

#[test]
fn a_hash_like_start_is_not_a_hash() {
    // A photo's bytes: a hash's prefix and anything after it.
    let mut photo = vec![7; 100];
    photo[20..23].copy_from_slice(&ACTION);
    assert!(HashMapping::new().swap(&photo).waiting.is_empty());
    let mut other = photo.clone();
    other[40] = 8;
    assert_eq!(
        swaps(&photo, &other),
        None,
        "its bytes must stay as they are"
    );
}

#[test]
fn a_mapping_keeps_its_kind() {
    let mut map = HashMapping::new();
    assert!(!map.insert(&hash(ACTION, 1), &hash(ENTRY, 2)));
    assert!(!map.insert(&hash(AGENT, 1), &hash(AGENT, 2)[..10]));
    assert!(map.insert(&hash(DNA, 1), &hash(DNA, 2)));
    assert_eq!(map.len(), 1);
}

#[test]
fn raw_tags_swap_too() {
    // An Assignments tag: a role index byte, then a Members link's action hash.
    let (old, new) = (hash(ACTION, 4), hash(ACTION, 5));
    let mut map = HashMapping::new();
    map.insert(&old, &new);
    let mut tag = vec![2];
    tag.extend_from_slice(&old);
    let mut want = vec![2];
    want.extend_from_slice(&new);
    assert_eq!(map.swap(&tag).bytes, want);
}

#[test]
fn short_or_plain_bytes_pass_through() {
    let map = HashMapping::new();
    let text = b"a post about value-form theory".to_vec();
    assert_eq!(map.swap(&text).bytes, text);
    assert!(map.swap(&ACTION).waiting.is_empty());
}

#[test]
fn same_but_hashes_allows_only_swapped_hashes() {
    let (old_action, new_action) = (hash(ACTION, 1), hash(ACTION, 2));
    let (agent, other_agent) = (hash(AGENT, 3), hash(AGENT, 4));
    let vote = |on: &[u8], by: &[u8], what: &[u8]| [&b"vote:"[..], on, by, what].concat();
    let old = vote(&old_action, &agent, b"yes");
    assert_eq!(swaps(&old, &old), Some(vec![]));
    let swapped = swaps(&old, &vote(&new_action, &agent, b"yes")).expect("only a hash");
    assert_eq!(swapped.len(), 1);
    assert_eq!(
        (&swapped[0].old, &swapped[0].new),
        (&old_action, &new_action)
    );
    let same = |new: &[u8]| super::same_but_hashes(&old, new);
    assert!(!same(&vote(&new_action, &agent, b"no!")), "changed text");
    assert!(!same(&vote(&new_action, &other_agent, b"yes")), "agents");
    assert!(!same(&vote(&agent, &agent, b"yes")), "another kind");
    assert!(!same(&old[1..]));
    let photo = |n| [&b"photo:"[..], &hash(ENTRY, n)].concat();
    assert!(!super::same_but_hashes(&photo(1), &photo(2)), "content");
}

/// A listing-like entry naming a space in its network seed: `<agent>.space.<action hash>`.
fn seed_entry(agent: &[u8], space: &[u8]) -> Vec<u8> {
    let text = [
        super::text::encode(agent),
        b".space.".to_vec(),
        super::text::encode(space),
    ]
    .concat();
    let mut e = vec![0x91, 0xd9, u8::try_from(text.len()).expect("short seed")];
    e.extend(text);
    e
}

#[test]
fn text_hashes_round_trip() {
    let h = hash(ACTION, 7);
    let text = super::text::encode(&h);
    assert_eq!(text.len(), super::text::TEXT_LEN);
    assert!(text.starts_with(b"uhCkk"));
    assert_eq!(super::text::decode(&text), Some(h));
    assert_eq!(
        super::text::decode(b"uhCkk not a hash at all, just words here......."),
        None
    );
}

#[test]
fn hashes_written_as_text_are_swapped_and_waited_for() {
    let (agent, old, new) = (hash(AGENT, 1), hash(ACTION, 2), hash(ACTION, 3));
    let before = seed_entry(&agent, &old);
    let waiting = HashMapping::new().swap(&before);
    assert_eq!(
        waiting.waiting_text,
        vec![old.clone()],
        "the space must move first"
    );
    assert!(waiting.waiting.is_empty());
    let mut map = HashMapping::new();
    map.insert(&old, &new);
    let after = map.swap(&before);
    assert!(after.waiting_text.is_empty());
    assert_eq!(after.bytes, seed_entry(&agent, &new));
    assert!(super::same_but_hashes(&before, &after.bytes));
    // The agent in the seed must stay: swapping it is not "only hashes".
    let other = seed_entry(&hash(AGENT, 9), &new);
    assert!(!super::same_but_hashes(&before, &other));
}
