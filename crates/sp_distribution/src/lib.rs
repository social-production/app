//! How a Distribution plan shares what a project produces (LAUNCH §6, ADR 0141). The rule is
//! part of the plan members vote on; people ask for a share with a claim; every reader works
//! out the same queue or draw from the same claims.

mod outcome;
mod terms;

pub use outcome::{outcome, seed_from, Claim, Outcome, Round};
pub use terms::{after, check_terms, claim_open, withdraw_open, Rule, Terms, AFTER_MAX};

#[cfg(test)]
mod tests;
