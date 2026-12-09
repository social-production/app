//! Who gets a share: the same answer in every member's app, from the same claims.

use std::collections::BTreeSet;

use crate::terms::Rule;

/// One person's claim; the earliest per person counts.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Claim<A> {
    pub who: A,
    pub at: i64,
}

/// One batch at one hand-out (`quantity`: what is left of it when the hand-out starts). `start` is when the hand-out
/// activity starts (microseconds since the epoch): a lottery draws then, and equal shares count
/// who was on the list then.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Round {
    pub rule: Rule,
    pub start: i64,
    pub quantity: Option<u32>,
    pub rotation: bool,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Outcome<A> {
    /// Everyone on the list this hand-out serves, in the order they are served (first come:
    /// the queue; lottery: the draw, once drawn; equal shares and before a draw: the order
    /// they joined).
    pub order: Vec<A>,
    /// How many of `order`, from the front, get one (everyone for equal shares).
    pub given: usize,
    /// False until the hand-out starts for a lottery (not drawn yet) or equal shares (the list
    /// can still grow).
    pub decided: bool,
    /// How many at the back of `order` joined after a lottery or equal shares started: they
    /// get whatever is left once the others have theirs.
    pub walk_ups: usize,
}

/// The queue or the draw for one hand-out at `now`. `claims` is the list (several claims per
/// person count once, from the earliest); a lottery and equal shares draw or split among those
/// on it by the start, and later joiners follow as walk-ups. `missed` is who missed out at the last hand-out (rotation draws them first);
/// `seed` comes from `seed_from` over every entry, so no one can choose the winners.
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
        rotation,
    } = *round;
    let started = now >= start;
    let mut sorted: Vec<Claim<A>> = claims.to_vec();
    sorted.sort_by(|a, b| a.at.cmp(&b.at).then_with(|| a.who.cmp(&b.who)));
    let mut seen = BTreeSet::new();
    sorted.retain(|c| seen.insert(c.who.clone()));
    // Lottery and equal shares count the list at the start; anyone joining later walks up and
    // gets whatever is left (owner, 9 Dec). First come serves everyone in join order.
    let (counted, late): (Vec<Claim<A>>, Vec<Claim<A>>) = sorted
        .into_iter()
        .partition(|c| rule == Rule::FirstCome || c.at <= start);
    let mut order: Vec<A> = counted.into_iter().map(|c| c.who).collect();
    let quantity = quantity.map_or(usize::MAX, |q| usize::try_from(q).unwrap_or(usize::MAX));
    let (given, decided) = match rule {
        Rule::Commons | Rule::Deliver => (0, true),
        Rule::EqualShares => (order.len(), started),
        Rule::FirstCome => (order.len().min(quantity), true),
        Rule::Lottery if started => {
            shuffle(&mut order, seed);
            (order.len().min(quantity), true)
        }
        Rule::Lottery => (0, false),
    };
    if rotation && rule == Rule::Lottery && decided {
        // A stable partition keeps each group's own order (time or draw).
        let (first, rest): (Vec<A>, Vec<A>) = order.into_iter().partition(|a| missed.contains(a));
        order = first.into_iter().chain(rest).collect();
    }
    let walk_ups = late.len();
    order.extend(late.into_iter().map(|c| c.who));
    Outcome {
        order,
        given,
        decided,
        walk_ups,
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
