//! What `get_project` puts together: the space's links and the decisions that passed.

use hdk::prelude::*;
use project_integrity::{Applied, LinkTypes};

/// Passed decisions, from the governance zome of this cell.
pub fn applied() -> ExternResult<Applied> {
    // Most spaces never voted on anything (ADR 0210).
    if links(LinkTypes::Proposals)?.is_empty() {
        return Ok(Applied::default());
    }
    match call(
        CallTargetCell::Local,
        ZomeName::from("governance"),
        "applied".into(),
        None,
        space_scope::pass(())?,
    )? {
        ZomeCallResponse::Ok(io) => io.decode().map_err(|e| wasm_error!(e)),
        other => Err(wasm_error!(WasmErrorInner::Guest(format!(
            "governance/applied: {other:?}"
        )))),
    }
}

/// The current space's links of `link_type` (members, signals, organizers hang off it).
pub fn links(link_type: LinkTypes) -> ExternResult<Vec<Link>> {
    migrate_origin::get_links(
        LinkQuery::try_new(space_scope::base()?, link_type)?,
        GetStrategy::default(),
    )
}

/// Read what hangs off the space at once, for a call that only reads: one trip to the network
/// instead of five in a row (ADR 0193).
pub fn look_ahead() -> ExternResult<()> {
    let space = space_scope::base()?;
    let queries = [
        LinkTypes::Members,
        LinkTypes::Signals,
        LinkTypes::Organizers,
        LinkTypes::Lineage,
        LinkTypes::Proposals,
    ]
    .map(|list| LinkQuery::try_new(space.clone(), list));
    let queries = queries.into_iter().collect::<ExternResult<Vec<_>>>()?;
    migrate_origin::look_ahead(queries, false)
}
