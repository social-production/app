//! Filing asset decisions that may come from outside the space (ADR 0136): a request or fund
//! mirrored from the requesting space, or a person's own request to the manager. Like a link's
//! mirror (`link_write.rs`), the proposer need not be a member and casts no vote here.

use hdk::prelude::*;
use project_integrity::{AssetMotion, EntryTypes, LinkTypes, Proposal, ProposalKind};

use crate::write::guest;

pub fn propose(motion: AssetMotion) -> ExternResult<ActionHash> {
    if !motion.mirrored() {
        return Err(guest("Join the project to propose changes."));
    }
    // A mirror is filed once; filing it again returns the first.
    for p in crate::reads::proposals()? {
        if let ProposalKind::Asset(m) = &p.entry.kind {
            if same_source(m, &motion) {
                return Ok(p.hash);
            }
        }
    }
    let membership = crate::calls::my_membership()?;
    let members = crate::voters::snapshot(
        &crate::roll::Roll::load()?,
        membership.as_ref(),
        sys_time()?,
        &mut crate::decide::Standing::default(),
        true,
    )?;
    let hash = create_entry(EntryTypes::Proposal(Proposal {
        space: space_scope::current()?,
        kind: ProposalKind::Asset(motion),
        membership,
        members,
        organizer: None,
    }))?;
    create_link(space_scope::base()?, hash.clone(), LinkTypes::Proposals, ())?;
    Ok(hash)
}

fn same_source(a: &AssetMotion, b: &AssetMotion) -> bool {
    let source = |m: &AssetMotion| match m {
        AssetMotion::Request(r) => r.source.clone(),
        AssetMotion::Fund { source, .. } => source.clone(),
        _ => None,
    };
    source(a).is_some() && source(a) == source(b)
}
