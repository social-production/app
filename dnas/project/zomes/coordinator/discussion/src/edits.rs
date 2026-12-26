//! Editing your own comment or chat message (ADR 0151). Messages are never updated
//! (integrity), so an edit is a new message by the same author, listed in the chat with the tag
//! `edit` followed by the original's hash. Readers show the original's id, votes, replies and
//! reports with the newest edit's words and photos, and mark it edited.

use std::collections::BTreeMap;

use acting::{create_entry, create_link, delete_link};
use discussion_integrity::{Attachment, ChatMessage, EntryTypes, LinkTypes};
use hdk::prelude::*;
use sp_attachment::check_body;

use crate::{anchor, files, guest, own, reads, scope, takedown};

const PREFIX: &[u8] = b"edit";

#[derive(Serialize, Deserialize, Debug)]
pub struct EditMessageInput {
    pub message: ActionHash,
    pub body: String,
    #[serde(default)]
    pub attachments: Vec<Attachment>,
}

fn tag_of(original: &ActionHash) -> Vec<u8> {
    [PREFIX, original.get_raw_39()].concat()
}

/// The original a tag edits, when it is an edit's tag.
pub fn original_of(tag: &[u8]) -> Option<ActionHash> {
    let raw = tag.strip_prefix(PREFIX)?;
    ActionHash::try_from_raw_39(raw.to_vec()).ok()
}

pub fn is_edit(link: &Link) -> bool {
    original_of(&link.tag.0).is_some()
}

/// Replace your message's words and photos.
pub fn edit(input: EditMessageInput) -> ExternResult<ActionHash> {
    let body = input.body.trim().to_string();
    check_body(&body, input.attachments.len()).map_err(|reason| guest(&reason))?;
    files::check(&input.attachments)?;
    let space = anchor()?;
    let mine = own::messages()?;
    let Some(original) = mine
        .iter()
        .find(|r| r.action_address() == &input.message)
        .and_then(|r| reads::decode(r).ok().flatten())
    else {
        return Err(guest("You can only edit your own message."));
    };
    if own::deleted()?.contains(&input.message) {
        return Err(guest("That message was deleted."));
    }
    let tag = tag_of(&input.message);
    let earlier = own::tagged(|t| t == tag.as_slice())?;
    let message = ChatMessage {
        pass: None,
        space: space.clone(),
        body,
        reply_to: original.reply_to,
        attachments: input.attachments,
    };
    let hash = create_entry(EntryTypes::ChatMessage(message))?;
    create_link(
        space,
        hash.clone(),
        LinkTypes::ChatMessages,
        LinkTag::new(tag),
    )?;
    for old in earlier {
        delete_link(old.link, GetOptions::default())?;
    }
    scope::touch()?;
    Ok(hash)
}

/// Take back the caller's edits of a message they are deleting.
pub fn forget(original: &ActionHash) -> ExternResult<()> {
    let tag = tag_of(original);
    for old in own::tagged(|t| t == tag.as_slice())? {
        delete_link(old.link, GetOptions::default())?;
    }
    Ok(())
}

/// The newest edit of each original, by the original's author: `(message, when)`.
pub fn newest(
    links: &[Link],
    authors: &BTreeMap<ActionHash, AgentPubKey>,
) -> ExternResult<BTreeMap<ActionHash, (ChatMessage, Timestamp)>> {
    // The caller's own edits first: they are on its chain before the network has them.
    let mut chosen: BTreeMap<ActionHash, (ActionHash, Timestamp)> = BTreeMap::new();
    let me = acting::me()?;
    // Only the original's author's edits count, so the time of your own never races another's.
    let now = sys_time()?;
    for own_link in own::tagged(|t| original_of(t).is_some())? {
        if let Some(original) = original_of(&own_link.tag) {
            if authors.get(&original) == Some(&me) {
                // Oldest first, so the newest stays.
                chosen.insert(original, (own_link.target, now));
            }
        }
    }
    for link in links {
        let Some(original) = original_of(&link.tag.0) else {
            continue;
        };
        if authors.get(&original) != Some(&link.author) || link.author == me {
            continue;
        }
        let Some(target) = link.target.clone().into_action_hash() else {
            continue;
        };
        if chosen
            .get(&original)
            .is_none_or(|(_, at)| *at < link.timestamp)
        {
            chosen.insert(original, (target, link.timestamp));
        }
    }
    let mut out = BTreeMap::new();
    for (original, (target, _)) in chosen {
        let Some(record) = reads::record(&target)? else {
            continue;
        };
        if Some(&migrate_origin::author(&record)) != authors.get(&original) {
            continue;
        }
        if let Some(message) = reads::decode(&record)? {
            out.insert(original, (message, migrate_origin::time(&record)));
        }
    }
    Ok(out)
}

/// One message's photos as readers see them now (a feed's comment row, ADR 0151): its
/// author's newest edit's, else its own.
pub fn photos(message: ActionHash) -> ExternResult<Vec<Attachment>> {
    if takedown::any_gone(&[message.clone(), anchor()?])? {
        return Ok(Vec::new());
    }
    let Some(record) = reads::record(&message)? else {
        return Ok(Vec::new());
    };
    let Some(original) = reads::decode(&record)? else {
        return Ok(Vec::new());
    };
    let tag = tag_of(&message);
    let query =
        LinkQuery::try_new(anchor()?, LinkTypes::ChatMessages)?.tag_prefix(LinkTag::new(tag));
    let links = migrate_origin::get_links(query, GetStrategy::default())?;
    let authors = BTreeMap::from([(message.clone(), migrate_origin::author(&record))]);
    Ok(newest(&links, &authors)?
        .remove(&message)
        .map_or(original.attachments, |(edit, _)| edit.attachments))
}
