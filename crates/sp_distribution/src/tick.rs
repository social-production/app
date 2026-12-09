//! A tick at a hand-out (owner, 9 Dec): the receiver ticks themselves, or someone who took a
//! role at the hand-out ticks them and cites that role. Either way the tick names the batch
//! and says how much they took, so whatever is left can go to the next in line or to walk-ups.

use crate::terms::QUANTITY_MAX;

/// A parsed tick tag.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct TickTag<'a> {
    pub amount: u32,
    /// The batch proposal's hash (39 bytes).
    pub batch: &'a [u8],
    /// The ticker's `Assignments` link (39 bytes), unless they ticked themselves.
    pub role: Option<&'a [u8]>,
}

/// A tick's tag: the amount, the batch, then the ticker's role link if they cite one.
#[must_use]
pub fn tick_tag(amount: u32, batch: &[u8], role: Option<&[u8]>) -> Vec<u8> {
    let mut tag = amount.to_le_bytes().to_vec();
    tag.extend_from_slice(batch);
    tag.extend_from_slice(role.unwrap_or_default());
    tag
}

/// A tick's amount, batch and cited role, when the tag is well formed.
#[must_use]
pub fn parse_tick(tag: &[u8]) -> Option<TickTag<'_>> {
    let (amount, rest) = tag.split_at_checked(4)?;
    let amount = u32::from_le_bytes(amount.try_into().ok()?);
    if amount == 0 || amount > QUANTITY_MAX {
        return None;
    }
    let (batch, role) = rest.split_at_checked(39)?;
    let role = match role.len() {
        0 => None,
        39 => Some(role),
        _ => return None,
    };
    Some(TickTag {
        amount,
        batch,
        role,
    })
}

/// How much one person gets by default: an equal share of `quantity` among `people`, else one.
#[must_use]
pub fn fair_share(equal: bool, quantity: Option<u32>, people: usize) -> u32 {
    match (equal, quantity) {
        (true, Some(q)) => {
            let n = u32::try_from(people.max(1)).unwrap_or(u32::MAX);
            (q / n).max(1)
        }
        _ => 1,
    }
}
