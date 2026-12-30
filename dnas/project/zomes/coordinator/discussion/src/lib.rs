//! Project chat API (docs/plans/M4-talk.md, ADR 0038): post, delete your own, and read the
//! newest page. Reads merge the network's view with the caller's own chain, so your own
//! message (or deletion) shows at once. The UI polls `list_messages` while the chat is open.
//! Photos and files and a private read mark came with ADR 0056.

mod edits;
mod engagement;
mod files;
mod media;
mod message_reports;
mod own;
mod reads;
mod report_links;
mod report_view;
mod reports;
mod scope;
mod standing;
mod takedown;
mod unused;
mod votes;

use acting::{create_entry, create_link, delete_entry, delete_link};
use discussion_integrity::{Attachment, ChatMessage, EntryTypes, LinkTypes};
use hdk::prelude::*;
use sp_attachment::check_body;
use sp_core::chat::PAGE_MAX;

pub use files::Bytes;
pub use message_reports::{MessageModeration, MessageReportInput};
pub use report_view::{ModerationView, ReportView};
pub use reports::{ReportInput, ReportVoteInput};
use scope::{enter, In};
pub use votes::{VoteInput, VoteView};

#[derive(Serialize, Deserialize, Debug)]
pub struct PostInput {
    pub body: String,
    pub reply_to: Option<ActionHash>,
    #[serde(default)]
    pub attachments: Vec<Attachment>,
}

/// One message as the chat shows it.
#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct MessageView {
    pub id: ActionHash,
    pub author: AgentPubKey,
    pub body: String,
    pub created_at: Timestamp,
    pub reply_to: Option<ReplyRef>,
    pub attachments: Vec<Attachment>,
    /// Its author's newest edit's time (ADR 0151); `None` when never edited.
    #[serde(default)]
    pub edited_at: Option<Timestamp>,
    /// A moderator removed it (ADR 0184): only its place is left, with no words or files.
    #[serde(default)]
    pub removed: bool,
}

/// The quoted original of a reply.
#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct ReplyRef {
    pub id: ActionHash,
    /// `None` when the original can't be reached yet.
    pub author: Option<AgentPubKey>,
    pub preview: String,
    /// Its author deleted it: the quote reads "Deleted message", as on web.
    pub deleted: bool,
}

/// Where a page of older messages starts: before this one.
#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct Before {
    pub at: Timestamp,
    pub id: ActionHash,
}

#[derive(Serialize, Deserialize, Debug, Default)]
pub struct OlderInput {
    /// The oldest message already read; `None` starts from the newest.
    pub before: Option<Before>,
    /// At most this many (200 when not said, 1,000 at most).
    pub limit: Option<u32>,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct OlderPage {
    /// Oldest first.
    pub messages: Vec<MessageView>,
    /// Ask for what comes before this next; `None` once the chat's start is reached.
    pub next: Option<Before>,
    /// Messages in this stretch that nobody online has right now.
    pub missing: u32,
}

/// A space's chat hangs off the space itself (its charter hash, ADR 0065).
pub(crate) fn anchor() -> ExternResult<ActionHash> {
    scope::current()
}

fn guest(reason: &str) -> WasmError {
    wasm_error!(WasmErrorInner::Guest(reason.into()))
}

#[hdk_extern]
pub fn post_message(call: In<PostInput>) -> ExternResult<ActionHash> {
    let input = enter(call)?;
    let body = input.body.trim().to_string();
    check_body(&body, input.attachments.len()).map_err(|reason| guest(&reason))?;
    files::check(&input.attachments)?;
    if let Some(parent) = &input.reply_to {
        if reads::record(parent)?.is_none() {
            return Err(guest(
                "The message you are replying to isn't here yet. Try again in a moment.",
            ));
        }
    }
    let message = ChatMessage {
        pass: None,
        space: anchor()?,
        body,
        reply_to: input.reply_to,
        attachments: input.attachments,
    };
    let hash = create_entry(EntryTypes::ChatMessage(message))?;
    create_link(anchor()?, hash.clone(), LinkTypes::ChatMessages, ())?;
    scope::touch()?;
    Ok(hash)
}

/// Take back your own message: its chat link and the entry go (web's `delete_own_comment`).
#[hdk_extern]
pub fn delete_message(call: In<ActionHash>) -> ExternResult<()> {
    let id = enter(call)?;
    let mine = own::messages()?;
    if !mine.iter().any(|r| r.action_address() == &id) {
        return Err(guest("You can only delete your own message."));
    }
    if own::deleted()?.contains(&id) {
        return Ok(());
    }
    for link in own::live_links_to(&id)? {
        delete_link(link, GetOptions::default())?;
    }
    edits::forget(&id)?;
    for chunk in files::chunks_of(&mine, &id)? {
        delete_entry(chunk)?;
    }
    delete_entry(id)?;
    scope::touch()
}

/// Add up to ten photos to your own new post, thread or request, once (ADR 0101); their parts
/// are uploaded first.
#[hdk_extern]
pub fn set_post_media(call: In<Vec<Attachment>>) -> ExternResult<ActionHash> {
    let attachments = enter(call)?;
    media::set(attachments)
}

/// A space's photos; empty when it has none or they can't be reached yet.
#[hdk_extern]
pub fn post_media(call: In<()>) -> ExternResult<Vec<Attachment>> {
    enter(call)?;
    media::get()
}

/// A space's photos and its author's edits of its title and text (ADR 0151).
#[hdk_extern]
pub fn post_version(call: In<()>) -> ExternResult<media::Version> {
    enter(call)?;
    media::version()
}

/// Edit your own post or thread: its text, photos and (a thread's) title (ADR 0151).
#[hdk_extern]
pub fn edit_post(call: In<media::EditInput>) -> ExternResult<ActionHash> {
    let input = enter(call)?;
    media::edit(input)
}

/// Edit your own comment or chat message (ADR 0151).
#[hdk_extern]
pub fn edit_message(call: In<edits::EditMessageInput>) -> ExternResult<ActionHash> {
    let input = enter(call)?;
    edits::edit(input)
}

/// One message's photos now, edits applied (a feed's comment row, ADR 0151).
#[hdk_extern]
pub fn message_photos(call: In<ActionHash>) -> ExternResult<Vec<Attachment>> {
    let message = enter(call)?;
    edits::photos(message)
}

/// One part of a file you're about to send (at most 1 MB); its hash goes in the message.
#[hdk_extern]
pub fn upload_chunk(bytes: Bytes) -> ExternResult<ActionHash> {
    files::upload(bytes)
}

/// A part of a file in this chat; `None` while it can't be reached.
#[hdk_extern]
pub fn get_chunk(hash: ActionHash) -> ExternResult<Option<Bytes>> {
    files::chunk(hash)
}

/// Mark the chat read up to `at` (private to you, on every device you sign in on).
#[hdk_extern]
pub fn mark_read(call: In<Timestamp>) -> ExternResult<()> {
    let at = enter(call)?;
    if own::read_at()?.is_none_or(|old| at > old) {
        acting::keep(own::READ, anchor()?, Some(at))?;
    }
    Ok(())
}

/// How far you've read this chat, on any of your devices.
#[hdk_extern]
pub fn read_at(call: In<()>) -> ExternResult<Option<Timestamp>> {
    enter(call)?;
    acting::only_reading();
    own::read_at()
}

/// Every space whose chat the caller wrote in (web's Public tab lists those too).
#[hdk_extern]
pub fn my_chat_spaces(_: ()) -> ExternResult<Vec<ActionHash>> {
    own::spaces()
}

/// The newest messages (up to `sp_core::chat::PAGE_MAX`), oldest first.
#[hdk_extern]
pub fn list_messages(call: In<()>) -> ExternResult<Vec<MessageView>> {
    enter(call)?;
    acting::only_reading();
    reads::list()
}

/// A page of messages further back, so a chat can be read to its first one (ADR 0171).
#[hdk_extern]
pub fn older_messages(call: In<OlderInput>) -> ExternResult<OlderPage> {
    let input = enter(call)?;
    reads::page(&input)
}

/// Vote a comment up or down, or take your vote back (ADR 0070).
#[hdk_extern]
pub fn vote_message(call: In<VoteInput>) -> ExternResult<()> {
    let input = enter(call)?;
    votes::set(&input)
}

/// Each comment's score and your own vote, in the order asked.
#[hdk_extern]
pub fn message_votes(call: In<Vec<ActionHash>>) -> ExternResult<Vec<VoteView>> {
    let ids = enter(call)?;
    if ids.len() > PAGE_MAX {
        return Err(guest("Too many comments at once."));
    }
    votes::of(&ids)
}

/// Report the space (web's ⋮ Report, ADR 0071): spam or serious harm, with what's wrong.
#[hdk_extern]
pub fn report_space(call: In<ReportInput>) -> ExternResult<ModerationView> {
    let input = enter(call)?;
    reports::submit(&input)
}

/// Vote yes (take it down) or no on the space's open report.
#[hdk_extern]
pub fn vote_report(call: In<ReportVoteInput>) -> ExternResult<ModerationView> {
    let input = enter(call)?;
    reports::vote(&input)
}

/// The space's moderation state and the report to show (guests and the index read it too).
#[hdk_extern]
pub fn moderation(call: In<()>) -> ExternResult<ModerationView> {
    enter(call)?;
    acting::only_reading();
    reports::status()
}

/// Report one of the space's chat messages or comments (ADR 0071 part b); `vote_report`
/// votes on it.
#[hdk_extern]
pub fn report_message(call: In<MessageReportInput>) -> ExternResult<ModerationView> {
    let input = enter(call)?;
    message_reports::submit(&input)
}

/// The reported messages among those asked, each with its state (guests read it too).
#[hdk_extern]
pub fn message_moderation(call: In<Vec<ActionHash>>) -> ExternResult<Vec<MessageModeration>> {
    let ids = enter(call)?;
    message_reports::of(&ids)
}
