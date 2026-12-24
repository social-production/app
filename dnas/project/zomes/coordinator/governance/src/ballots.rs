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
        Ok(Self(reads::votes(proposal)?))
    }

    /// Add votes known some other way: the caller's own, which the network may not show yet.
    pub fn add(&mut self, votes: Vec<Found<Vote>>) {
        for vote in votes {
            if self.0.iter().all(|v| v.hash != vote.hash) {
                self.0.push(vote);
            }
        }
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

    /// The vote of `person` that counts now.
    pub fn of(&self, person: &AgentPubKey) -> Option<&Found<Vote>> {
        self.at(None).into_iter().find(|v| &v.author == person)
    }
}
