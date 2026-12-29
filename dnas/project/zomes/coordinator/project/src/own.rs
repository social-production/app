//! The caller's own live links of one type in the current space, read from its source chain
//! (visible at once). In the commons a person has links in many spaces (ADR 0065).

use acting::query_shared as query;
use hdk::prelude::*;
use project_integrity::LinkTypes;

/// `(create action, first tag byte)` for each own link of `link_type` not yet deleted.
pub fn live_links(link_type: LinkTypes) -> ExternResult<Vec<(ActionHash, u8)>> {
    let base = space_scope::base()?;
    Ok(live(link_type, |link| link.base_address == base)?
        .into_iter()
        .map(|(record, link)| {
            (
                record.action_address().clone(),
                acting::own_tag(&link.tag).first().copied().unwrap_or(0),
            )
        })
        .collect())
}

/// `(create action, when)` for each own live link of `link_type` in the current space.
pub fn live_links_at(link_type: LinkTypes) -> ExternResult<Vec<(ActionHash, Timestamp)>> {
    let base = space_scope::base()?;
    // When a link was first made takes a look-up of its own: only for this space's (ADR 0205).
    Ok(live(link_type, |link| link.base_address == base)?
        .into_iter()
        .map(|(record, _)| {
            (
                record.action_address().clone(),
                migrate_origin::time(&record),
            )
        })
        .collect())
}

/// Each own live link of `link_type` in any space, with its create action.
pub fn live_anywhere(link_type: LinkTypes) -> ExternResult<Vec<(ActionHash, CreateLinkData)>> {
    Ok(live(link_type, |_| true)?
        .into_iter()
        .map(|(record, link)| (record.action_address().clone(), link))
        .collect())
}

fn live(
    link_type: LinkTypes,
    wanted: impl Fn(&CreateLinkData) -> bool,
) -> ExternResult<Vec<(Record, CreateLinkData)>> {
    let scoped: ScopedLinkType = link_type.try_into()?;
    let made = query(ChainQueryFilter::new().action_type(ActionType::CreateLink))?;
    let found: Vec<(Record, CreateLinkData)> = made
        .iter()
        .filter_map(|record| match &record.action().data {
            ActionData::CreateLink(link)
                if link.zome_index == scoped.zome_index
                    && link.link_type == scoped.zome_type
                    && wanted(link) =>
            {
                Some((record.clone(), link.clone()))
            }
            _ => None,
        })
        .collect();
    if found.is_empty() {
        return Ok(found);
    }
    let deletes = query(ChainQueryFilter::new().action_type(ActionType::DeleteLink))?;
    let deleted: Vec<&ActionHash> = deletes
        .iter()
        .filter_map(|record| match &record.action().data {
            ActionData::DeleteLink(gone) => Some(&gone.link_add_address),
            _ => None,
        })
        .collect();
    Ok(found
        .into_iter()
        .filter(|(record, _)| !deleted.contains(&record.action_address()))
        .collect())
}
