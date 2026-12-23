//! A body's asset management project (ADR 0136): once the network approves the body, one of its
//! purchasers opens a project of type "asset-management" and links its directory listing from
//! the body. Two purchasers may race; every reader takes the earliest link by someone who was a purchaser.

use acting::create_link;
use hdk::prelude::*;
use holding_integrity::LinkTypes;

use crate::{guest_error, read};

#[derive(Serialize, Deserialize, Debug)]
pub struct OpenProjectInput {
    pub body: ActionHash,
    /// The project's directory listing.
    pub listing: ActionHash,
}

/// The listing of the body's project, if one is open.
pub fn of(body: &ActionHash, ever: &[AgentPubKey]) -> ExternResult<Option<ActionHash>> {
    let mut links = migrate_origin::get_links(
        LinkQuery::try_new(body.clone(), LinkTypes::BodyProject)?,
        GetStrategy::Network,
    )?;
    links.sort_by_key(|l| l.timestamp);
    Ok(links
        .into_iter()
        .filter(|l| ever.contains(&l.author))
        .find_map(|l| l.target.into_action_hash()))
}

/// Link the body's project: only a purchaser, only once the body is approved, and only once.
pub fn open(input: OpenProjectInput) -> ExternResult<ActionHash> {
    let Some(view) = read::one(&input.body)? else {
        return Err(guest_error("That holding body isn't listed (yet)."));
    };
    let me = agent_info()?.agent_initial_pubkey;
    if !view.purchasers.contains(&me) {
        return Err(guest_error("Only the body's purchasers open its project."));
    }
    if view.standing != "approved" {
        return Err(guest_error(
            "The body's project opens once the network approves it.",
        ));
    }
    if view.project.is_some() {
        return Err(guest_error("This body's project is already open."));
    }
    create_link(input.body, input.listing, LinkTypes::BodyProject, ())
}
