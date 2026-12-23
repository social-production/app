//! Who may write what, in a chat and in the inbox (ADR 0043).

use hdi::prelude::*;
use sp_call::check_call;
use sp_core::chat::check_message;

use crate::attachments::{validate_chunk, validate_message_files};
use crate::report::{validate_report, validate_vote};
use crate::service::{validate_request, validate_status};
use sp_core::conversation::{check_title, ChatKind, INBOX_TAG_MAX};

use crate::rights::{manages, member, message_author};
use crate::{
    invalid, network, Edit, EntryTypes, Leave, LinkTypes, Message, Network, UnitEntryTypes,
};

/// The chat's creator and kind, or why this write doesn't belong in the inbox.
fn chat() -> ExternResult<Result<(AgentPubKey, ChatKind), String>> {
    Ok(match network()? {
        Network::Chat(creator, kind) => Ok((creator, kind)),
        Network::Inbox => Err("the inbox holds only invitations".into()),
    })
}

pub fn validate_entry(
    entry: &EntryTypes,
    author: &AgentPubKey,
) -> ExternResult<ValidateCallbackResult> {
    // The author's own commit of a private entry is validated with the entry in hand.
    if let EntryTypes::Declined(d) = entry {
        return validate_declined(&d.seed);
    }
    let (creator, kind) = match chat()? {
        Ok(chat) => chat,
        Err(reason) => return invalid(&reason),
    };
    let group = kind == ChatKind::Group;
    let manager = |by: Option<&ActionHash>| manages(author, by, &creator);
    match entry {
        EntryTypes::Invite(i) if &i.agent == author => invalid("people don't invite themselves"),
        EntryTypes::Invite(i) => allow(manager(i.by.as_ref())?, "only the chat's manager invites"),
        EntryTypes::Message(m) => validate_message(m, author, &creator),
        EntryTypes::Title(_) if !group => invalid("only groups have a name"),
        EntryTypes::Title(t) => match check_title(&t.title) {
            Ok(()) => allow(manager(t.by.as_ref())?, "only the manager names a group"),
            Err(reason) => invalid(&reason),
        },
        EntryTypes::Manager(_) | EntryTypes::Picture(_) => validate_admin(entry, author, group),
        EntryTypes::Removal(_) if !group => invalid("only groups remove people"),
        EntryTypes::Removal(r) if &r.agent == author => {
            invalid("leave instead of removing yourself")
        }
        EntryTypes::Removal(r) => allow(manager(r.by.as_ref())?, "only the manager removes people"),
        EntryTypes::Leave(_) if !group => invalid("only groups can be left"),
        EntryTypes::Leave(l) => validate_leave(l, author, &creator),
        EntryTypes::Edit(e) => validate_edit(e, author),
        EntryTypes::Pin(p) => {
            if message_author(&p.message)?.is_none() {
                return invalid("only messages are pinned");
            }
            let allowed = if group {
                manager(p.by.as_ref())?
            } else {
                member(author, p.by.as_ref(), &creator)?
            };
            allow(allowed, "in a group only the manager pins")
        }
        EntryTypes::Seen(_) if group => invalid("only direct chats show read receipts"),
        EntryTypes::Seen(r) => allow(
            member(author, r.invite.as_ref(), &creator)?,
            "only people in the chat mark it read",
        ),
        EntryTypes::Chunk(c) => validate_chunk(c, author, &creator),
        EntryTypes::Call(_) if group => invalid("only direct chats have calls"),
        EntryTypes::Call(c) => match check_call(&c.call_id, &c.outcome, c.seconds) {
            Ok(()) => allow(
                member(author, c.invite.as_ref(), &creator)?,
                "only people in the chat log its calls",
            ),
            Err(reason) => invalid(&reason),
        },
        EntryTypes::Report(_)
        | EntryTypes::ReportVote(_)
        | EntryTypes::ServiceRequest(_)
        | EntryTypes::RequestStatus(_) => validate_cited(entry, author, &creator),
        EntryTypes::ReadMark(_) | EntryTypes::Prefs(_) => validate_private(),
        EntryTypes::Declined(_) => invalid("declines are checked above"),
    }
}

/// Co-managers and the group photo (ADR 0122): only in groups, and only by a manager.
fn validate_admin(
    entry: &EntryTypes,
    author: &AgentPubKey,
    group: bool,
) -> ExternResult<ValidateCallbackResult> {
    let creator = match chat()? {
        Ok((creator, _)) if group => creator,
        _ => return invalid("only groups have managers and a photo"),
    };
    let creator = &creator;
    match entry {
        EntryTypes::Manager(m) if m.on && &m.agent == author => {
            invalid("a manager is made by another manager")
        }
        EntryTypes::Manager(m) => allow(
            manages(author, m.by.as_ref(), creator)?,
            "only a manager makes managers",
        ),
        EntryTypes::Picture(p) if p.bytes.is_empty() || p.bytes.len() > crate::PICTURE_MAX => {
            invalid("a group photo is at most 96 KB")
        }
        EntryTypes::Picture(p) => allow(
            manages(author, p.by.as_ref(), creator)?,
            "only a manager sets the photo",
        ),
        _ => invalid("not a manager or photo entry"),
    }
}

fn validate_declined(seed: &str) -> ExternResult<ValidateCallbackResult> {
    if seed.len() > INBOX_TAG_MAX {
        return invalid("an invitation's seed is too long");
    }
    validate_private_of(UnitEntryTypes::Declined)
}

/// Reports (ADR 0075) and service requests (ADR 0076): each checks what it cites.
fn validate_cited(
    entry: &EntryTypes,
    author: &AgentPubKey,
    creator: &AgentPubKey,
) -> ExternResult<ValidateCallbackResult> {
    match entry {
        EntryTypes::Report(r) => validate_report(r, author, creator),
        EntryTypes::ReportVote(v) => validate_vote(v, author, creator),
        EntryTypes::ServiceRequest(r) => validate_request(r, author, creator),
        EntryTypes::RequestStatus(s) => validate_status(s, author, creator),
        _ => invalid("not a cited entry"),
    }
}

fn allow(ok: bool, reason: &str) -> ExternResult<ValidateCallbackResult> {
    if ok {
        Ok(ValidateCallbackResult::Valid)
    } else {
        invalid(reason)
    }
}

/// Read marks and list settings stay on their author's chain; they only have to be in a chat.
pub fn validate_private() -> ExternResult<ValidateCallbackResult> {
    match chat()? {
        Ok(_) => Ok(ValidateCallbackResult::Valid),
        Err(reason) => invalid(&reason),
    }
}

/// A private entry: declines live in the inbox (ADR 0061), the rest in a chat.
pub fn validate_private_of(unit: UnitEntryTypes) -> ExternResult<ValidateCallbackResult> {
    match (unit, network()?) {
        (UnitEntryTypes::Declined, Network::Inbox) => Ok(ValidateCallbackResult::Valid),
        (UnitEntryTypes::Declined, Network::Chat(..)) => invalid("declines live in the inbox"),
        _ => validate_private(),
    }
}

fn validate_leave(
    l: &Leave,
    author: &AgentPubKey,
    creator: &AgentPubKey,
) -> ExternResult<ValidateCallbackResult> {
    if !member(author, l.invite.as_ref(), creator)? {
        return invalid("only people in the group leave it");
    }
    match &l.successor {
        None => Ok(ValidateCallbackResult::Valid),
        Some(next) if next == author => invalid("a leaving manager hands over to someone else"),
        Some(_) => allow(
            manages(author, l.by.as_ref(), creator)?,
            "only the manager hands the group over",
        ),
    }
}

fn validate_edit(e: &Edit, author: &AgentPubKey) -> ExternResult<ValidateCallbackResult> {
    if let Err(reason) = check_message(&e.body) {
        return invalid(&reason);
    }
    allow(
        message_author(&e.message)?.as_ref() == Some(author),
        "people edit only their own messages",
    )
}

fn validate_message(
    m: &Message,
    author: &AgentPubKey,
    creator: &AgentPubKey,
) -> ExternResult<ValidateCallbackResult> {
    let files = validate_message_files(m, author)?;
    if files != ValidateCallbackResult::Valid {
        return Ok(files);
    }
    if !member(author, m.invite.as_ref(), creator)? {
        return invalid("only people invited to the chat write in it");
    }
    if let Some(parent) = &m.reply_to {
        if message_author(parent)?.is_none() {
            return invalid("a reply answers a message");
        }
    }
    Ok(ValidateCallbackResult::Valid)
}

pub fn validate_link(
    link_type: LinkTypes,
    action: &TypedAction<CreateLinkData>,
) -> ExternResult<ValidateCallbackResult> {
    if matches!(link_type, LinkTypes::Inbox) {
        return validate_inbox(action);
    }
    if let Err(reason) = chat()? {
        return invalid(&reason);
    }
    let Some(target) = action.target_address.clone().into_action_hash() else {
        return invalid("a chat link points at an entry's action");
    };
    let signed = must_get_action(target)?;
    let want = match link_type {
        LinkTypes::Invites => UnitEntryTypes::Invite,
        LinkTypes::Titles => UnitEntryTypes::Title,
        LinkTypes::Messages => UnitEntryTypes::Message,
        LinkTypes::Removals => UnitEntryTypes::Removal,
        LinkTypes::Leaves => UnitEntryTypes::Leave,
        LinkTypes::Edits => UnitEntryTypes::Edit,
        LinkTypes::Pins => UnitEntryTypes::Pin,
        LinkTypes::Seens => UnitEntryTypes::Seen,
        LinkTypes::Calls => UnitEntryTypes::Call,
        LinkTypes::Reports => UnitEntryTypes::Report,
        LinkTypes::ReportVotes => UnitEntryTypes::ReportVote,
        LinkTypes::Requests => UnitEntryTypes::ServiceRequest,
        LinkTypes::RequestStatuses => UnitEntryTypes::RequestStatus,
        LinkTypes::Managers => UnitEntryTypes::Manager,
        LinkTypes::Pictures => UnitEntryTypes::Picture,
        LinkTypes::Inbox => unreachable!("handled above"),
    };
    // Whether the entry itself was allowed is the entry's own validation.
    allow(
        is_type(signed.action(), want)?
            && migrate_proof::author_of(signed.action_address())?
                == migrate_proof::link_origin(action)?.author,
        "people list only their own entries, each under its own link",
    )
}

/// An invitation sits on the invited person's key, comes from the sender's key, and is small.
fn validate_inbox(action: &TypedAction<CreateLinkData>) -> ExternResult<ValidateCallbackResult> {
    if let Network::Chat(..) = network()? {
        return invalid("invitations go to the inbox");
    }
    if action.base_address.clone().into_agent_pub_key().is_none() {
        return invalid("an invitation sits on a person's key");
    }
    let from = action.target_address.clone().into_agent_pub_key();
    if from != Some(migrate_proof::link_origin(action)?.author) {
        return invalid("an invitation points at its sender");
    }
    if pass_proof::own_tag(&action.tag).len() > INBOX_TAG_MAX {
        return invalid("an invitation is too large");
    }
    Ok(ValidateCallbackResult::Valid)
}

/// The action creates an entry of this zome's `unit` type (never guessed from bytes).
pub fn is_type(action: &Action, unit: UnitEntryTypes) -> ExternResult<bool> {
    let scoped: ScopedEntryDefIndex = unit.try_into()?;
    Ok(matches!(
        (action.action_type(), action.entry_type()),
        (ActionType::Create, Some(EntryType::App(def)))
            if def.zome_index == scoped.zome_index && def.entry_index == scoped.zome_type
    ))
}
