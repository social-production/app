//! How a Distribution plan shares what a project produces (LAUNCH §6, ADR 0141). The rule is
//! part of the plan members vote on; people join a standing interest list; each hand-out
//! serves it by the rule, and every reader works out the same queue or draw.

mod outcome;
mod terms;

pub use outcome::{outcome, seed_from, Claim, Outcome, Round};
pub use terms::{check_terms, keeps_list, Rule, Terms};

#[cfg(test)]
mod tests;
