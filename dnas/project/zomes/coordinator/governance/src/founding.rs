//! The Network software is founded prebuilt (ADR 0130): its founder writes its values and an
//! operations plan in its first hour, the plan passes without votes, and the service is in
//! Activity from then on, like any service whose plan led it there.

use hdk::prelude::*;
use project_integrity::ProposalKind;
use sp_governance::plans::PlanKind;

use crate::calls;

/// Whether `kind`, filed now by this agent, is the Network software's founding plan.
pub fn filing(kind: &ProposalKind) -> ExternResult<bool> {
    let me = agent_info()?.agent_initial_pubkey;
    is_founding_plan(kind, &me, sys_time()?)
}

/// Whether a plan `author` filed `at` is the Network software's founding plan.
pub fn is_founding_plan(
    kind: &ProposalKind,
    author: &AgentPubKey,
    at: Timestamp,
) -> ExternResult<bool> {
    if !matches!(kind, ProposalKind::Plan(p) if p.kind == PlanKind::Organisation) {
        return Ok(false);
    }
    let Some(charter) = calls::base_charter()? else {
        return Ok(false);
    };
    if !sp_scope::is_network_software(&charter.mode, &charter.title, &charter.tags) {
        return Ok(false);
    }
    let Some(space) = get(space_scope::current()?, GetOptions::default())? else {
        return Ok(false);
    };
    let origin = migrate_origin::origin(&space);
    let after = at.as_micros() - origin.time.as_micros();
    Ok(&origin.author == author
        && (0..=sp_scope::NETWORK_SOFTWARE_FOUNDING_MICROS).contains(&after))
}
