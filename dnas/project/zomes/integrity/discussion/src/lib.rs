//! Talk inside one project (ADR 0038). M4a: the project chat. As on web, anyone signed in may
//! write in a project's chat (the membrane is open, ADR 0006), so nothing here reads membership.
//! Messages are never edited (web's project chat has no edit); only their author deletes one.
//! Photos and files ride along since ADR 0056 (rules from `sp_attachment`, as ADR 0049), and
//! a private read mark keeps "unread" per person rather than per device (ADR 0044).
//! A thread's or post's chat is its comments (ADR 0070): replies nest under `reply_to`, and
//! anyone signed in votes a comment up or down with a `MessageVotes` link.
//! Reports (web's ⋮ Report, ADR 0071) live here too: rules in `report.rs`; `takedown.rs` points
//! at what a moderator removed (ADR 0184).

mod report;
mod takedown;

use hdi::prelude::*;
use sp_attachment::{check_attachment, check_body, check_chunk};
use sp_core::chat::check_message;

#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct ChatMessage {
    /// The space whose chat this is (its charter's create hash, ADR 0065).
    pub space: ActionHash,
    pub body: String,
    /// The message this one answers (web's `parent_id`), shown as a quote.
    pub reply_to: Option<ActionHash>,
    /// Photos and files (web's `message_attachments`); the body may then be empty.
    #[serde(default)]
    pub attachments: Vec<Attachment>,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}

/// One photo or file: its description and the chunks holding its bytes, in order.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Attachment {
    pub kind: String,
    pub name: String,
    pub mime: String,
    pub size: u32,
    pub chunks: Vec<ActionHash>,
}

/// Part of an attachment's bytes (at most `sp_attachment::CHUNK_MAX`), written by the
/// message's author before the message.
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Chunk {
    #[serde(with = "serde_bytes")]
    pub bytes: Vec<u8>,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}

#[derive(Serialize, Deserialize)]
#[serde(tag = "type")]
#[hdk_entry_types]
#[unit_enum(UnitEntryTypes)]
pub enum EntryTypes {
    ChatMessage(ChatMessage),
    Chunk(Chunk),
    Report(Report),
}

pass_proof::cites!(EntryTypes: ChatMessage, Chunk, Report);

pub use report::Report;
pub use takedown::{pointer_in, pointer_tag, Pointer};

#[derive(Serialize, Deserialize)]
#[hdk_link_types]
pub enum LinkTypes {
    /// The message's space → the message, linked by the message's author (ADR 0065).
    ChatMessages,
    /// A message → the agent voting on it; tag `[sp_discussion::UP]` or `[DOWN]` (ADR 0070).
    MessageVotes,
    /// A reported item (a space's charter hash) → a report, by its reporter (ADR 0071).
    Reports,
    /// A report → the agent voting on it; tag `[sp_moderation::YES]` or `[NO]`. Never deleted:
    /// a changed vote is a newer link, so every reader replays the same history.
    ReportVotes,
    /// A space → an item in it (or itself) that a moderator removed for a child abuse report;
    /// the tag names the report and the removal in the directory (`takedown.rs`, ADR 0184).
    /// Never deleted; it counts only while the directory says that the removal stands.
    Takedowns,
}

#[hdk_extern]
pub fn genesis_self_check(_data: GenesisSelfCheckData) -> ExternResult<ValidateCallbackResult> {
    Ok(ValidateCallbackResult::Valid)
}

/// These name a moderator's record in the directory (`migrate_proof::refused`).
const ELSEWHERE: migrate_proof::Elsewhere = migrate_proof::Elsewhere {
    entries: &[],
    links: &[LinkTypes::Takedowns as u8],
};

#[hdk_extern]
pub fn validate(op: Op) -> ExternResult<ValidateCallbackResult> {
    if let Some(reason) = migrate_proof::refused(&op, ELSEWHERE)? {
        return invalid(reason);
    }
    match op.flattened::<EntryTypes, LinkTypes>()? {
        FlatOp::CreateEntry(OpEntry::CreateEntry { app_entry, action })
        | FlatOp::CreateRecord(OpRecord::CreateEntry { app_entry, action }) => match app_entry {
            // A carried copy is judged as its original author's (ADR 0146).
            EntryTypes::ChatMessage(m) => {
                let origin = migrate_proof::entry_origin(&action, migrate_proof::Kind::Create, &m)?;
                validate_message(&m, &origin)
            }
            EntryTypes::Chunk(c) => match check_chunk(c.bytes.len()) {
                Ok(()) => Ok(ValidateCallbackResult::Valid),
                Err(reason) => invalid(&reason),
            },
            EntryTypes::Report(r) => {
                let origin = migrate_proof::entry_origin(&action, migrate_proof::Kind::Create, &r)?;
                report::validate_report(&r, &origin)
            }
        },
        FlatOp::CreateEntry(OpEntry::UpdateEntry { .. })
        | FlatOp::CreateRecord(OpRecord::UpdateEntry { .. })
        | FlatOp::Update(_) => invalid("chat messages are never edited"),
        FlatOp::CreateRecord(OpRecord::DeleteEntry { action })
        | FlatOp::Delete(OpDelete { action }) => {
            let original = must_get_action(action.deletes_address.clone())?;
            if is_type(original.action(), UnitEntryTypes::Report)? {
                invalid("reports are never taken back")
            } else if migrate_proof::removes_own_entry(&action)? {
                Ok(ValidateCallbackResult::Valid)
            } else {
                invalid("only a message's author can delete it")
            }
        }
        FlatOp::Link(OpLink::CreateLink { link_type, action })
        | FlatOp::CreateRecord(OpRecord::CreateLink { link_type, action }) => {
            validate_create_link(link_type, &action)
        }
        FlatOp::Link(OpLink::DeleteLink {
            action, link_type, ..
        }) => {
            if matches!(
                link_type,
                LinkTypes::Reports | LinkTypes::ReportVotes | LinkTypes::Takedowns
            ) {
                invalid("reports, their votes and removals are never taken back")
            } else if migrate_proof::removes_own_link(&action)? {
                Ok(ValidateCallbackResult::Valid)
            } else {
                invalid("only the link's author can remove it")
            }
        }
        _ => Ok(ValidateCallbackResult::Valid),
    }
}

fn validate_message(
    m: &ChatMessage,
    origin: &migrate_proof::Origin,
) -> ExternResult<ValidateCallbackResult> {
    let text = if m.attachments.is_empty() {
        check_message(&m.body)
    } else {
        check_body(&m.body, m.attachments.len())
    };
    if let Err(reason) = text {
        return invalid(&reason);
    }
    for a in &m.attachments {
        let size = usize::try_from(a.size).unwrap_or(usize::MAX);
        if let Err(reason) = check_attachment(&a.kind, &a.name, &a.mime, size, a.chunks.len()) {
            return invalid(&reason);
        }
        for chunk in &a.chunks {
            let signed = must_get_action(chunk.clone())?;
            if !is_type(signed.action(), UnitEntryTypes::Chunk)?
                || migrate_proof::author_of(chunk)? != origin.author
            {
                return invalid("a message's files are parts its author wrote");
            }
        }
    }
    // A moved reply was checked where it was written, and what it answers may have stayed there.
    if let Some(parent) = m.reply_to.as_ref().filter(|_| !origin.moved) {
        let record = must_get_valid_record(parent.clone())?;
        if !is_message(record.action())? {
            return invalid("a reply answers a chat message");
        }
    }
    Ok(ValidateCallbackResult::Valid)
}

fn validate_create_link(
    link_type: LinkTypes,
    action: &TypedAction<CreateLinkData>,
) -> ExternResult<ValidateCallbackResult> {
    match link_type {
        LinkTypes::ChatMessages => validate_link(action),
        LinkTypes::MessageVotes => validate_vote(action),
        LinkTypes::Reports => report::validate_listing(action),
        LinkTypes::ReportVotes => report::validate_vote(action),
        LinkTypes::Takedowns => takedown::validate_pointer(action),
    }
}

/// People vote as themselves, up or down, on a chat message (ADR 0070).
fn validate_vote(action: &TypedAction<CreateLinkData>) -> ExternResult<ValidateCallbackResult> {
    let author = migrate_proof::link_origin(action)?.author;
    if action.target_address.clone().into_agent_pub_key().as_ref() != Some(&author) {
        return invalid("people vote as themselves");
    }
    if !sp_discussion::is_vote_tag(pass_proof::own_tag(&action.tag)) {
        return invalid("a vote is up or down");
    }
    let Some(base) = action.base_address.clone().into_action_hash() else {
        return invalid("a vote is on a comment");
    };
    let record = must_get_valid_record(base)?;
    if is_message(record.action())? {
        Ok(ValidateCallbackResult::Valid)
    } else {
        invalid("a vote is on a comment")
    }
}

/// Only a message's author lists it, so deleting their link takes it out of the chat for good.
fn validate_link(action: &TypedAction<CreateLinkData>) -> ExternResult<ValidateCallbackResult> {
    let Some(target) = action.target_address.clone().into_action_hash() else {
        return invalid("a chat link points at a message");
    };
    let record = must_get_valid_record(target)?;
    if !is_message(record.action())?
        || migrate_proof::record_author(&record)? != migrate_proof::link_origin(action)?.author
    {
        return invalid("people list only their own messages in the chat");
    }
    let message = record
        .entry()
        .to_app_option::<ChatMessage>()
        .map_err(|e| wasm_error!(e))?;
    match message {
        Some(m) if AnyLinkableHash::from(m.space.clone()) == action.base_address => {
            Ok(ValidateCallbackResult::Valid)
        }
        _ => invalid("a message is listed in its own space's chat"),
    }
}

/// The action creates a `ChatMessage` of this zome (never decided by guessing from bytes).
pub fn is_message(action: &Action) -> ExternResult<bool> {
    is_type(action, UnitEntryTypes::ChatMessage)
}

/// The action creates an entry of this zome's `kind`.
pub fn is_type(action: &Action, kind: UnitEntryTypes) -> ExternResult<bool> {
    let scoped: ScopedEntryDefIndex = kind.try_into()?;
    Ok(matches!(
        (action.action_type(), action.entry_type()),
        (ActionType::Create, Some(EntryType::App(def)))
            if def.zome_index == scoped.zome_index && def.entry_index == scoped.zome_type
    ))
}

pub(crate) fn invalid(reason: &str) -> ExternResult<ValidateCallbackResult> {
    Ok(ValidateCallbackResult::Invalid(reason.to_string()))
}
