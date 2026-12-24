//! The records that hold a removed item's content (ADR 0184), for the seed to erase its copies.
//! Votes, memberships and the reports themselves hold none and stay.

use std::collections::BTreeSet;

use discussion_integrity::{ChatMessage, LinkTypes};
use hdk::prelude::*;

use super::any_gone;
use crate::{anchor, edits, reads};

/// `dna.yaml`: the project zome's links and this one's.
const PROJECT: ZomeIndex = ZomeIndex(1);
const DISCUSSION: ZomeIndex = ZomeIndex(2);

/// Every content entry of `item`: this whole space, or one of its messages with its edits.
pub fn of(item: &ActionHash) -> ExternResult<Vec<EntryHash>> {
    let space = anchor()?;
    let mut out = BTreeSet::new();
    add(item, &mut out)?;
    let links = if *item == space {
        let mut found = migrate_origin::get_links(
            LinkQuery::new(
                space,
                LinkTypeFilter::Dependencies(vec![PROJECT, DISCUSSION]),
            ),
            GetStrategy::default(),
        )?;
        let kept: Vec<ScopedLinkType> = [LinkTypes::Reports, LinkTypes::Takedowns]
            .into_iter()
            .map(TryInto::try_into)
            .collect::<Result<_, _>>()?;
        found.retain(|l| {
            !kept
                .iter()
                .any(|k| k.zome_index == l.zome_index && k.zome_type == l.link_type)
        });
        found
    } else {
        let mut found = migrate_origin::get_links(
            LinkQuery::try_new(space, LinkTypes::ChatMessages)?,
            GetStrategy::default(),
        )?;
        found.retain(|l| edits::original_of(&l.tag.0).as_ref() == Some(item));
        found
    };
    for l in links {
        if let Some(target) = l.target.into_action_hash() {
            add(&target, &mut out)?;
        }
    }
    Ok(out.into_iter().collect())
}

/// The entry at `hash`, and the files it lists while it can still be read. The action stays when
/// its entry is erased, so later calls still name it.
fn add(hash: &ActionHash, out: &mut BTreeSet<EntryHash>) -> ExternResult<()> {
    let Some(entry) = entry_of(hash) else {
        return Ok(());
    };
    out.insert(entry);
    let Some(record) = get(hash.clone(), GetOptions::local())? else {
        return Ok(());
    };
    let message: Option<ChatMessage> = reads::decode(&record)?;
    for chunk in message
        .into_iter()
        .flat_map(|m| m.attachments)
        .flat_map(|a| a.chunks)
    {
        out.extend(entry_of(&chunk));
    }
    Ok(())
}

fn entry_of(hash: &ActionHash) -> Option<EntryHash> {
    let action = must_get_action(hash.clone()).ok()?;
    action.action().entry_hash().cloned()
}

/// The author of a removed item, whose directory notes list it.
pub fn author(item: &ActionHash) -> ExternResult<AgentPubKey> {
    Ok(migrate_origin::action(must_get_action(item.clone())?.action()).author)
}

#[derive(Serialize, Deserialize, Debug)]
pub struct Behind {
    pub entries: Vec<EntryHash>,
    pub author: AgentPubKey,
}

pub fn read(item: &ActionHash) -> ExternResult<Behind> {
    // Only what is removed is erased, whatever the caller asks.
    if !any_gone(std::slice::from_ref(item))? {
        return Err(crate::guest("That isn't removed."));
    }
    Ok(Behind {
        entries: of(item)?,
        author: author(item)?,
    })
}
