//! What a space's decisions add up to, for the other zomes (`get_project` starts with it).

use hdk::prelude::*;
use project_integrity::{Applied, LinkTypes};

use crate::apply::{state, Standing};
use crate::roll::Roll;

pub fn applied() -> ExternResult<Applied> {
    // Nothing proposed, nothing decided: true of most spaces, and seen without the members, the
    // charter or anybody's standing (ADR 0210).
    let proposals = LinkQuery::try_new(space_scope::base()?, LinkTypes::Proposals)?;
    if migrate_origin::get_links(proposals, GetStrategy::default())?.is_empty() {
        return Ok(Applied::default());
    }
    Ok(state(&mut Standing::default(), &Roll::load()?)?.applied)
}
