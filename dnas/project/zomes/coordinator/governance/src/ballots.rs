//! Everyone's votes on one proposal, and which of them count at a moment (ADR 0191): each
//! person's latest, as a vote can be changed until its decision is made.

use hdk::prelude::*;
use project_integrity::Vote;
use sp_governance::votes::{counting, Cast};

use crate::reads::{self, Found};

/// Every vote on a proposal this node can see, replaced ones included.
#[derive(Default)]
pub struct Ballots(Vec<Found<Vote>>);

impl Ballots {
    pub fn read(proposal: &ActionHash) -> ExternResult<Self> {
        let mut all = reads::votes(proposal)?;
        // A vote just cast counts for the one who cast it, though the network lags.
        for mine in reads::my_votes(proposal)? {
            if all.iter().all(|v| v.hash != mine.hash) {
                all.push(mine);
            }
        }
        Ok(Self(all))
    }

    /// The votes that count at `until`, one a person; `None` for the latest there are.
    pub fn at(&self, until: Option<Timestamp>) -> Vec<&Found<Vote>> {
        let casts: Vec<Cast<'_, AgentPubKey, ActionHash>> = self
            .0
            .iter()
            .map(|v| Cast {
                person: &v.author,
                vote: &v.hash,
                replaces: v.entry.replaces.as_ref(),
                at: v.at.as_micros(),
            })
            .collect();
        counting(&casts, until.map(|t| t.as_micros()))
            .into_iter()
            .map(|i| &self.0[i])
            .collect()
    }

    /// The vote of `person` that counts at `until`.
    pub fn of(&self, person: &AgentPubKey, until: Option<Timestamp>) -> Option<&Found<Vote>> {
        self.at(until).into_iter().find(|v| &v.author == person)
    }
}
