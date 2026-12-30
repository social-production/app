//! Which lists have anything on them (ADR 0210). Most spaces were never voted, planned or talked in,
//! and reading each of those lists the usual way costs a call of its own to find that out.

use hdk::prelude::*;

/// For each of `bases`, whether it has a link of each of `types`, on the network or by the caller.
/// A link that no longer counts may be among them, so only a "no" says something.
pub fn any_links<T>(bases: &[ActionHash], types: &[T]) -> ExternResult<Vec<Vec<bool>>>
where
    T: Copy + TryInto<ScopedLinkType, Error = WasmError>,
    LinkTypeFilter: TryFrom<T, Error = WasmError>,
{
    let mut asked = Vec::new();
    let mut lists: Vec<(AnyLinkableHash, ScopedLinkType)> = Vec::new();
    for base in bases {
        for kind in types {
            let query = LinkQuery::new(base.clone(), LinkTypeFilter::try_from(*kind)?);
            asked.push(GetLinksInput::from_query(query, GetStrategy::default()));
            lists.push((base.clone().into(), (*kind).try_into()?));
        }
    }
    let found = HDK.with(|h| h.borrow().get_links(asked))?;
    let made = crate::query(ChainQueryFilter::new().action_type(ActionType::CreateLink))?;
    let mine = |(base, kind): &(AnyLinkableHash, ScopedLinkType)| {
        made.iter().any(|r| match &r.action().data {
            ActionData::CreateLink(l) => {
                l.zome_index == kind.zome_index
                    && l.link_type == kind.zome_type
                    && l.base_address == *base
            }
            _ => false,
        })
    };
    let used: Vec<bool> = lists
        .iter()
        .zip(&found)
        .map(|(list, links)| !links.is_empty() || mine(list))
        .collect();
    Ok(used
        .chunks(types.len().max(1))
        .map(<[bool]>::to_vec)
        .collect())
}
