//! Decision records (ADR 0009, 0033, 0040): proposals, votes, outcomes and challenges. Split out
//! of `lib.rs` for size; their rules are in `governance.rs` and `challenge.rs`.

use hdi::prelude::*;

use crate::ProposalKind;

#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Proposal {
    /// The space it decides for: its charter's create hash (ADR 0065).
    pub space: ActionHash,
    pub kind: ProposalKind,
    /// The proposer's own `Members` link. Only a link request mirrored from another project
    /// may come from someone who isn't a member here (ADR 0042).
    pub membership: Option<ActionHash>,
    /// `Members` links counted as the population N (ADR 0033).
    pub members: Vec<ActionHash>,
    /// The proposer's `Organizer` record in an organizer-controlled event (ADR 0061).
    #[serde(default)]
    pub organizer: Option<ActionHash>,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Eq)]
pub enum VoteChoice {
    Yes,
    No,
    /// Recorded but not counted (web's "neutral").
    Neutral,
}

/// One person's vote on a proposal. It can be changed until the decision is made: a newer vote
/// names the one it replaces (ADR 0191).
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Vote {
    pub proposal: ActionHash,
    /// The voter's `Members` link; `None` only on a #platform project, where any Full member
    /// may vote and the recount keeps only Full standing (ADR 0109).
    pub membership: Option<ActionHash>,
    pub choice: VoteChoice,
    /// The voter's earlier vote this one takes the place of.
    #[serde(default)]
    pub replaces: Option<ActionHash>,
    /// How many changes led to this vote: 0 for a first one.
    #[serde(default)]
    pub change: u8,
    /// The voter's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}

/// Closes a proposal. Validators recompute the result from the cited votes, against the
/// snapshot plus the members the cited challenges add (ADR 0040). Readers go by it only if
/// everyone's latest vote from before it gives the same result (ADR 0191).
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Outcome {
    pub proposal: ActionHash,
    pub votes: Vec<ActionHash>,
    pub passed: bool,
    #[serde(default)]
    pub challenges: Vec<ActionHash>,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}

/// Memberships from before a proposal that its snapshot left out (ADR 0040).
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Challenge {
    pub proposal: ActionHash,
    /// The challenger's own `Members` link.
    pub membership: ActionHash,
    pub omitted: Vec<ActionHash>,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}
