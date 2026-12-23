//! Blocking a person (ADR 0133): private `Block` entries on your own chain. Only your devices
//! read them; the UI folds the blocked person's content away. Unblocking deletes the entry.

use acting::{create_entry, delete_entry, query};
use hdk::prelude::*;
use identity_integrity::{Block, EntryTypes, UnitEntryTypes};

#[derive(Serialize, Deserialize, Debug)]
pub struct BlockView {
    pub agent: AgentPubKey,
    pub at: Timestamp,
}

/// Your live blocks: each blocked agent with the entry that blocks them and when.
fn live() -> ExternResult<Vec<(ActionHash, AgentPubKey, Timestamp)>> {
    let creates = query(
        ChainQueryFilter::new()
            .entry_type(EntryType::App(UnitEntryTypes::Block.try_into()?))
            .include_entries(true),
    )?;
    let deleted: Vec<ActionHash> = query(ChainQueryFilter::new().action_type(ActionType::Delete))?
        .into_iter()
        .filter_map(|r| match &r.action().data {
            ActionData::Delete(d) => Some(d.deletes_address.clone()),
            _ => None,
        })
        .collect();
    Ok(creates
        .into_iter()
        .filter(|r| !deleted.contains(r.action_address()))
        .filter_map(|r| {
            let block = r.entry().to_app_option::<Block>().ok().flatten()?;
            Some((
                r.action_address().clone(),
                block.agent,
                migrate_origin::time(&r),
            ))
        })
        .collect())
}

/// The people you've blocked, newest first.
#[hdk_extern]
pub fn my_blocks(_: ()) -> ExternResult<Vec<BlockView>> {
    let mut out: Vec<BlockView> = live()?
        .into_iter()
        .map(|(_, agent, at)| BlockView { agent, at })
        .collect();
    out.sort_by_key(|b| std::cmp::Reverse(b.at));
    Ok(out)
}

/// Block `agent`; blocking someone already blocked changes nothing.
#[hdk_extern]
pub fn block(agent: AgentPubKey) -> ExternResult<()> {
    if live()?.iter().any(|(_, a, _)| a == &agent) {
        return Ok(());
    }
    create_entry(EntryTypes::Block(Block { agent }))?;
    Ok(())
}

/// Unblock `agent`.
#[hdk_extern]
pub fn unblock(agent: AgentPubKey) -> ExternResult<()> {
    for (hash, _, _) in live()?.into_iter().filter(|(_, a, _)| a == &agent) {
        delete_entry(hash)?;
    }
    Ok(())
}
