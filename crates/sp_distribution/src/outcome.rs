//! Who gets a share: the same answer in every member's app, from the same claims.

use std::collections::BTreeSet;

use crate::terms::Rule;

/// One person's claim; the earliest per person counts.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Claim<A> {
    pub who: A,
    pub at: i64,
}

/// A plan's checked settings (`check_terms`) for one run of its activity, for working out its
/// outcome. Times are microseconds since the epoch: `closes` and `draw` are `terms::after` the
/// `start`, and claims made before the start don't count.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Round {
    pub rule: Rule,
    pub start: i64,
    pub quantity: Option<u32>,
    pub closes: Option<i64>,
    pub draw: Option<i64>,
    pub rotation: bool,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Outcome<A> {
    /// Everyone whose claim counts, in the order they are served (first come: the queue;
    /// lottery: the draw, once drawn; equal shares and before a draw: the order they claimed).
    pub order: Vec<A>,
    /// How many of `order`, from the front, get one (everyone for equal shares).
    pub given: usize,
    /// False until a lottery's draw time: nobody has won yet.
    pub decided: bool,
}

/// The queue or the draw at `now`. `claims` may hold several claims per person; `missed` is who
/// missed out last time (rotation puts them first); `seed` comes from `seed_from` over every
/// claim, so no one can choose the winners.
#[must_use]
pub fn outcome<A: Ord + Clone>(
    round: &Round,
    claims: &[Claim<A>],
    missed: &BTreeSet<A>,
    seed: u64,
    now: i64,
) -> Outcome<A> {
    let Round {
        rule,
        start,
        quantity,
        closes,
        draw,
        rotation,
    } = *round;
    let mut counted: Vec<Claim<A>> = claims
        .iter()
        .filter(|c| crate::terms::claim_open(rule, start, closes, c.at))
        .cloned()
        .collect();
    counted.sort_by(|a, b| a.at.cmp(&b.at).then_with(|| a.who.cmp(&b.who)));
    let mut seen = BTreeSet::new();
    counted.retain(|c| seen.insert(c.who.clone()));
    let mut order: Vec<A> = counted.into_iter().map(|c| c.who).collect();
    let quantity = quantity.map_or(usize::MAX, |q| usize::try_from(q).unwrap_or(usize::MAX));
    let (given, decided) = match rule {
        Rule::Commons => (0, true),
        Rule::EqualShares => (order.len(), closes.is_some_and(|c| now > c)),
        Rule::FirstCome => (order.len().min(quantity), true),
        Rule::Lottery if draw.is_some_and(|d| now >= d) => {
            shuffle(&mut order, seed);
            (order.len().min(quantity), true)
        }
        Rule::Lottery => (0, false),
    };
    if rotation && decided {
        // A stable partition keeps each group's own order (time or draw).
        let (first, rest): (Vec<A>, Vec<A>) = order.into_iter().partition(|a| missed.contains(a));
        order = first.into_iter().chain(rest).collect();
    }
    Outcome {
        order,
        given,
        decided,
    }
}

/// A seed from the bytes of every claim's hash, sorted, so it is the same for every reader
/// and nobody controls it alone (FNV-1a, then mixed).
#[must_use]
pub fn seed_from(mut hashes: Vec<Vec<u8>>) -> u64 {
    hashes.sort();
    let mut h: u64 = 0xcbf2_9ce4_8422_2325;
    for byte in hashes.iter().flatten() {
        h ^= u64::from(*byte);
        h = h.wrapping_mul(0x0100_0000_01b3);
    }
    mix(h)
}

fn mix(mut z: u64) -> u64 {
    z = (z ^ (z >> 30)).wrapping_mul(0xbf58_476d_1ce4_e5b9);
    z = (z ^ (z >> 27)).wrapping_mul(0x94d0_49bb_1331_11eb);
    z ^ (z >> 31)
}

/// Fisher–Yates with splitmix64.
fn shuffle<A>(items: &mut [A], seed: u64) {
    let mut state = seed;
    for i in (1..items.len()).rev() {
        state = state.wrapping_add(0x9e37_79b9_7f4a_7c15);
        let bound = u64::try_from(i).unwrap_or(u64::MAX).saturating_add(1);
        let j = usize::try_from(mix(state) % bound).unwrap_or(0);
        items.swap(i, j);
    }
}
