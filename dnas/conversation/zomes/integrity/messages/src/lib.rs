//! Direct messages and group chats (ADR 0043). Each chat is a clone of this DNA seeded
//! `<creator key>.<kind>.<nonce>`: its creator invites people, and only the creator and the
//! people they invited write there. The uncloned base cell is everyone's inbox: an `Inbox` link
//! on a person's key carries an invitation (the chat's seed), encrypted to them.

mod admission;
pub use admission::{admitted, Admission};
mod group;
pub use group::{Manager, Picture, PICTURE_MAX};
mod attachments;
mod chat;
mod report;
mod rights;
mod service;

pub use chat::is_type;
pub use report::{Declined, Report, ReportVote};
pub use service::{RequestStatus, ServiceRequest};

use hdi::prelude::*;
use sp_attachment::preview_text;
use sp_core::chat::preview;
use sp_core::conversation::{chat_seed, ChatKind};

/// The manager brings `agent` into the chat (web's `conversation_members` row).
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Invite {
    pub agent: AgentPubKey,
    /// How the author manages the chat: `None` for its creator, else the `Leave` that handed
    /// the group to them (ADR 0045). The same on every manager's write.
    pub by: Option<ActionHash>,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}

#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Message {
    pub body: String,
    /// The message this one answers (web's `reply_to_id`), shown as a quote.
    pub reply_to: Option<ActionHash>,
    /// The author's invitation; `None` for the chat's creator.
    pub invite: Option<ActionHash>,
    /// Photos and files (web's `message_attachments`, ADR 0049); the body may then be empty.
    pub attachments: Vec<Attachment>,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}

impl Message {
    /// What a quote, a pin or a list row shows: the text, else "Photo" or the file's name.
    #[must_use]
    pub fn preview(&self) -> String {
        let first = self.attachments.first();
        preview(&preview_text(
            &self.body,
            first.map(|a| (a.kind.as_str(), a.name.as_str())),
        ))
    }
}

/// One photo or file on a message: web's `kind`, `filename`, `content_type`, `byte_size`,
/// and the `Chunk`s that hold its bytes, in order.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Attachment {
    pub kind: String,
    pub name: String,
    pub mime: String,
    pub size: u32,
    pub chunks: Vec<ActionHash>,
}

/// Part of an attachment's bytes (at most `sp_attachment::CHUNK_MAX`), written by the
/// message's author before the message. `invite` is theirs (`None` for the creator).
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Chunk {
    #[serde(with = "serde_bytes")]
    pub bytes: Vec<u8>,
    pub invite: Option<ActionHash>,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}

/// A group's name; the newest one by its manager at the time counts (web's rename).
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Title {
    pub title: String,
    pub by: Option<ActionHash>,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}

/// The manager takes `agent` out of a group (web's `remove_group_member`).
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Removal {
    pub agent: AgentPubKey,
    pub by: Option<ActionHash>,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}

/// The author leaves a group (web's `leave_group`). `invite` is theirs (`None` for the
/// creator); a leaving manager names who takes over, citing their own `by`.
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Leave {
    pub invite: Option<ActionHash>,
    pub successor: Option<AgentPubKey>,
    pub by: Option<ActionHash>,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}

/// A new text for the author's own message (web's `edit_message`); the newest one shows.
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Edit {
    pub message: ActionHash,
    pub body: String,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}

/// Pin or unpin a message for everyone (web's `conversation_pins`). In a direct chat either
/// person pins (`by` is their invitation, `None` for the creator); in a group the manager
/// does (`by` as on `Invite`).
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Pin {
    pub message: ActionHash,
    pub pinned: bool,
    pub by: Option<ActionHash>,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}

/// How far the author has read (web's `last_read_at`). Private: never leaves their chain.
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct ReadMark {
    pub at: Timestamp,
}

/// How far the author has read, for the other person in a direct chat (web's `peer_read_at`,
/// shown as ✓✓ on their messages). Public, unlike `ReadMark`; web shows receipts only in
/// direct chats, so groups have none. `invite` is the author's (`None` for the creator).
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Seen {
    pub at: Timestamp,
    pub invite: Option<ActionHash>,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}

/// A finished voice call in a direct chat (web's `log_call`, ADR 0051): "Voice call · 4:12",
/// "Missed call" or "Call declined". Either phone may write it; the first per `call_id` shows.
/// `invite` is the author's (`None` for the creator).
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Call {
    pub call_id: String,
    /// "completed", "missed" or "declined".
    pub outcome: String,
    pub seconds: u32,
    pub invite: Option<ActionHash>,
    /// The writer's device's pass (ADR 0175).
    #[serde(default)]
    pub pass: Option<ActionHash>,
}

/// The author's own list settings for this chat (web's `list_pinned_at`, `muted_at`,
/// `hidden_at`); the newest counts. Private, like `ReadMark`.
#[hdk_entry_helper]
#[derive(Clone, PartialEq)]
pub struct Prefs {
    pub pinned: bool,
    pub muted: bool,
    /// Hidden until something newer than this arrives.
    pub hidden_at: Option<Timestamp>,
}

#[derive(Serialize, Deserialize)]
#[serde(tag = "type")]
#[hdk_entry_types]
#[unit_enum(UnitEntryTypes)]
pub enum EntryTypes {
    Invite(Invite),
    Message(Message),
    Title(Title),
    #[entry_type(visibility = "private")]
    ReadMark(ReadMark),
    Removal(Removal),
    Leave(Leave),
    Edit(Edit),
    Pin(Pin),
    #[entry_type(visibility = "private")]
    Prefs(Prefs),
    Seen(Seen),
    Chunk(Chunk),
    Call(Call),
    Report(Report),
    ReportVote(ReportVote),
    #[entry_type(visibility = "private")]
    Declined(Declined),
    ServiceRequest(ServiceRequest),
    RequestStatus(RequestStatus),
    Manager(Manager),
    Picture(Picture),
}

pass_proof::cites!(EntryTypes: Invite, Message, Title, Removal, Leave, Edit, Pin, Seen, Chunk, Call, Report, ReportVote, ServiceRequest, RequestStatus, Manager, Picture);

#[derive(Serialize, Deserialize)]
#[hdk_link_types]
pub enum LinkTypes {
    /// Chat anchor → an invitation, by the manager: who is in the chat.
    Invites,
    /// Chat anchor → a message, by its author.
    Messages,
    /// Chat anchor → a group name, by the manager.
    Titles,
    /// Inbox network only: a person's key → the sender's key, the tag an invitation encrypted
    /// to that person.
    Inbox,
    /// Chat anchor → a removal, a leave, an edit, a pin, a `Seen`, a `Call`, a report or a
    /// report vote (ADR 0075), a service request or its status (ADR 0076), each by its
    /// entry's author.
    Removals,
    Leaves,
    Edits,
    Pins,
    Seens,
    Calls,
    Reports,
    ReportVotes,
    Requests,
    RequestStatuses,
    /// Chat anchor → a manager grant or a group photo, by a manager (ADR 0122).
    Managers,
    Pictures,
}

/// Which network this cell is: one chat (its creator and kind) or the inbox.
#[derive(Debug)]
pub enum Network {
    Chat(AgentPubKey, ChatKind),
    Inbox,
}

pub fn network() -> ExternResult<Network> {
    let seed = dna_info()?.modifiers.network_seed;
    Ok(match chat_seed(&seed) {
        Some((creator, kind)) => match AgentPubKeyB64::from_b64_str(creator) {
            Ok(key) => Network::Chat(key.into(), kind),
            Err(_) => Network::Inbox,
        },
        None => Network::Inbox,
    })
}

#[hdk_extern]
pub fn genesis_self_check(data: GenesisSelfCheckData) -> ExternResult<ValidateCallbackResult> {
    admission::self_check(&data)
}

#[hdk_extern]
pub fn validate(op: Op) -> ExternResult<ValidateCallbackResult> {
    match op.flattened::<EntryTypes, LinkTypes>()? {
        FlatOp::CreateEntry(OpEntry::CreateEntry { app_entry, action })
        | FlatOp::CreateRecord(OpRecord::CreateEntry { app_entry, action }) => {
            // A carried copy is judged as its original author's (ADR 0146).
            let origin =
                migrate_proof::app_origin(&action, migrate_proof::Kind::Create, &app_entry)?;
            chat::validate_entry(&app_entry, &origin.author)
        }
        FlatOp::CreateRecord(OpRecord::CreatePrivateEntry { app_entry_type, .. }) => {
            chat::validate_private_of(app_entry_type)
        }
        FlatOp::CreateEntry(OpEntry::UpdateEntry { .. })
        | FlatOp::CreateRecord(OpRecord::UpdateEntry { .. })
        | FlatOp::Update(_) => invalid("chat entries are never edited"),
        FlatOp::CreateRecord(OpRecord::DeleteEntry { action })
        | FlatOp::Delete(OpDelete { action }) => {
            let original = must_get_action(action.deletes_address.clone())?;
            let own = migrate_proof::removes_own_entry(&action)?;
            let message = chat::is_type(original.action(), UnitEntryTypes::Message)?;
            if own && (message || chat::is_type(original.action(), UnitEntryTypes::Chunk)?) {
                Ok(ValidateCallbackResult::Valid)
            } else {
                invalid("only a message's author deletes it (and its files); nothing else goes")
            }
        }
        FlatOp::Link(OpLink::CreateLink { link_type, action })
        | FlatOp::CreateRecord(OpRecord::CreateLink { link_type, action }) => {
            chat::validate_link(link_type, &action)
        }
        FlatOp::Link(OpLink::DeleteLink { action, .. }) => {
            if migrate_proof::removes_own_link(&action)? {
                Ok(ValidateCallbackResult::Valid)
            } else {
                invalid("only the link's author can remove it")
            }
        }
        FlatOp::AgentActivity(OpActivity::AgentValidationPkg {
            membrane_proof,
            action,
        }) => admission::validate_joining(action.author(), membrane_proof.as_ref()),
        _ => Ok(ValidateCallbackResult::Valid),
    }
}

pub(crate) fn invalid(reason: &str) -> ExternResult<ValidateCallbackResult> {
    Ok(ValidateCallbackResult::Invalid(reason.to_string()))
}
