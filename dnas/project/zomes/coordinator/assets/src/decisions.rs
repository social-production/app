//! Asset decisions of a space, from `governance::asset_decisions` (ADR 0136).

use hdk::prelude::*;
use project_integrity::{AssetMotion, ProposalKind};
use sp_governance::Verdict;
use space_scope::{guest, In};

#[derive(Deserialize, Debug, Clone)]
pub struct Decision {
    pub id: ActionHash,
    /// Who proposed it: a request's custodian (ADR 0138).
    pub author: AgentPubKey,
    pub kind: ProposalKind,
    pub status: Verdict,
    pub closed_at: Option<Timestamp>,
}

impl Decision {
    pub fn motion(&self) -> Option<&AssetMotion> {
        match &self.kind {
            ProposalKind::Asset(m) => Some(m),
            _ => None,
        }
    }
}

pub fn of(space: &ActionHash) -> ExternResult<Vec<Decision>> {
    let input = In {
        space: Some(space.clone()),
        input: (),
    };
    let response = call(
        CallTargetCell::Local,
        ZomeName::from("governance"),
        "asset_decisions".into(),
        None,
        input,
    )?;
    match response {
        ZomeCallResponse::Ok(io) => io.decode().map_err(|e| guest(&e.to_string())),
        other => Err(guest(&format!("governance/asset_decisions: {other:?}"))),
    }
}

/// `None` while any side is voting, `Some(false)` when one refused, `Some(true)` when every side
/// passed a decision that `matches`.
pub fn sides(sides: &[Vec<Decision>], matches: impl Fn(&AssetMotion) -> bool) -> Option<bool> {
    let mut all = true;
    for side in sides {
        let found: Vec<&Decision> = side
            .iter()
            .filter(|d| d.motion().is_some_and(&matches))
            .collect();
        if found.iter().any(|d| d.status == Verdict::Passed) {
            continue;
        }
        if found.is_empty() || found.iter().any(|d| d.status == Verdict::Open) {
            all = false;
            continue;
        }
        return Some(false);
    }
    all.then_some(true)
}
