//! How a project shares what it produces (LAUNCH §6, ADR 0141). The Distribution plan names the
//! methods it may use; each batch registered during Activity picks one; people join that
//! batch's list; each hand-out serves it by the method, and every reader works out the same
//! queue or draw.

mod outcome;
mod terms;
mod tick;

pub use outcome::{outcome, seed_from, Claim, Outcome, Round};
pub use terms::{
    check_batch, check_methods, keeps_list, BatchTerms, Rule, ITEM_MAX, QUANTITY_MAX, UNIT_MAX,
};
pub use tick::{fair_share, parse_tick, tick_tag, TickTag};

#[cfg(test)]
mod tests;
