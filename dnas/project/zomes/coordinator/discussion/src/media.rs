//! A space's photos and edits (ADR 0101, 0151). A post's, thread's or request's space keeps them
//! as chat messages by its founder, listed in the space's chat with the tag `media` (photos, and
//! once edited, the text) or `title` (an edited title), so they are not comments. The newest of
//! each wins. No integrity change: the messages, their parts and the links are the chat's own
//! (ADR 0056).

use acting::{create_entry, create_link, delete_link};
use discussion_integrity::{Attachment, ChatMessage, EntryTypes, LinkTypes};
use hdk::prelude::*;

use crate::{anchor, files, guest, own, reads, scope, takedown};

/// The tag of the chat link that lists a space's photos (and, once edited, its text).
pub const TAG: &[u8] = b"media";
/// The tag of the chat link that lists a thread's edited title.
pub const TITLE: &[u8] = b"title";
/// Photos on one space: as many as a chat message holds (`sp_attachment::ATTACHMENTS_MAX`), so
/// the integrity check that already applies to the message is the only limit (owner, 2026-12-03).
pub const PHOTOS_MAX: usize = 10;

/// What a space shows now: its photos, and its edited title and text (`None` when not edited).
#[derive(Serialize, Deserialize, Debug, Default)]
pub struct Version {
    pub attachments: Vec<Attachment>,
    pub title: Option<String>,
    pub text: Option<String>,
    /// When it was last edited; `None` when it never was.
    pub edited_at: Option<Timestamp>,
}

/// An edit of your own space: its whole text (and a thread's title) and its photos.
#[derive(Serialize, Deserialize, Debug)]
pub struct EditInput {
    pub title: Option<String>,
    pub text: String,
    #[serde(default)]
    pub attachments: Vec<Attachment>,
}

/// The space's founder: the author of its charter.
fn founder(space: &ActionHash) -> ExternResult<Option<AgentPubKey>> {
    Ok(reads::record(space)?.map(|r| migrate_origin::author(&r)))
}

fn check_founder(space: &ActionHash) -> ExternResult<()> {
    if founder(space)? != Some(acting::me()?) {
        return Err(guest("Only its author can change this."));
    }
    Ok(())
}

fn check_photos(attachments: &[Attachment]) -> ExternResult<()> {
    if attachments.len() > PHOTOS_MAX || !attachments.iter().all(|a| a.kind == "image") {
        return Err(guest(&format!("Add up to {PHOTOS_MAX} photos.")));
    }
    files::check(attachments)
}

/// Write one founder message under `tag`, replacing the caller's earlier ones under it.
fn write(
    space: ActionHash,
    tag: &[u8],
    body: String,
    attachments: Vec<Attachment>,
) -> ExternResult<ActionHash> {
    let earlier = own::tagged(|t| t == tag)?;
    let message = ChatMessage {
        pass: None,
        space: space.clone(),
        body,
        reply_to: None,
        attachments,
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

/// Add the photos to your own new space, once (the create forms).
pub fn set(attachments: Vec<Attachment>) -> ExternResult<ActionHash> {
    if attachments.is_empty() {
        return Err(guest(&format!("Add up to {PHOTOS_MAX} photos.")));
    }
    check_photos(&attachments)?;
    let space = anchor()?;
    check_founder(&space)?;
    if !own::tagged(|t| t == TAG)?.is_empty() {
        return Err(guest("This already has its photos."));
    }
    write(space, TAG, String::new(), attachments)
}

/// Edit your own space: its text and photos (one message), and a thread's title.
pub fn edit(input: EditInput) -> ExternResult<ActionHash> {
    let text = input.text.trim().to_string();
    sp_core::chat::check_message(&text).map_err(|reason| guest(&reason))?;
    check_photos(&input.attachments)?;
    let space = anchor()?;
    check_founder(&space)?;
    if let Some(title) = input.title.map(|t| t.trim().to_string()) {
        if title.is_empty() || title.chars().count() > sp_core::project::TITLE_MAX {
            return Err(guest("A title is 1–200 characters."));
        }
        write(space.clone(), TITLE, title, Vec::new())?;
    }
    write(space, TAG, text, input.attachments)
}

/// Whether a chat link lists a space's version rather than a comment.
pub fn is_media(link: &Link) -> bool {
    link.tag.0 == TAG || link.tag.0 == TITLE
}

/// The founder's newest message under `tag`: the caller's own chain when they are the founder
/// (it has every write at once), else the network's links.
fn newest(
    space: &ActionHash,
    founder: &AgentPubKey,
    tag: &[u8],
) -> ExternResult<Option<(ChatMessage, Timestamp)>> {
    let ids: Vec<ActionHash> = if *founder == acting::me()? {
        own::tagged(|t| t == tag)?
            .into_iter()
            .rev()
            .map(|l| l.target)
            .collect()
    } else {
        let mut links = migrate_origin::get_links(
            LinkQuery::try_new(space.clone(), LinkTypes::ChatMessages)?,
            GetStrategy::default(),
        )?;
        links.retain(|l| l.tag.0 == tag && &l.author == founder);
        links.sort_by_key(|l| std::cmp::Reverse(l.timestamp));
        links
            .into_iter()
            .filter_map(|l| l.target.into_action_hash())
            .collect()
    };
    for id in ids {
        let Some(record) = reads::record(&id)? else {
            continue;
        };
        if migrate_origin::author(&record) != *founder {
            continue;
        }
        if let Some(message) = reads::decode(&record)? {
            return Ok(Some((message, migrate_origin::time(&record))));
        }
    }
    Ok(None)
}

/// The space's photos and edits as they stand.
pub fn version() -> ExternResult<Version> {
    let space = anchor()?;
    if takedown::any_gone(std::slice::from_ref(&space))? {
        return Ok(Version::default());
    }
    let Some(founder) = founder(&space)? else {
        return Ok(Version::default());
    };
    let mut out = Version::default();
    if let Some((media, at)) = newest(&space, &founder, TAG)? {
        out.attachments = media.attachments;
        if !media.body.trim().is_empty() {
            out.text = Some(media.body);
            out.edited_at = Some(at);
        }
    }
    if let Some((title, at)) = newest(&space, &founder, TITLE)? {
        out.title = Some(title.body);
        out.edited_at = Some(out.edited_at.map_or(at, |e| e.max(at)));
    }
    Ok(out)
}

/// The space's photos (the feed's read).
pub fn get() -> ExternResult<Vec<Attachment>> {
    Ok(version()?.attachments)
}
