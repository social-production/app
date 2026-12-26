//! Reading a chat: the newest linked messages plus the caller's own, with reply quotes.

use std::collections::{BTreeMap, BTreeSet};

use hdk::prelude::*;
use messages_integrity::{is_type, Edit, LinkTypes, Message, UnitEntryTypes};

use crate::entries::all;
use crate::people::Chat;
use crate::{
    anchor, calls, own, pins, Before, MessageView, OlderInput, OlderPage, ReplyRef, MESSAGES,
};

/// One record: the local copy first (messages never change once written), then the network.
pub fn record(hash: &ActionHash) -> ExternResult<Option<Record>> {
    Ok(records(std::slice::from_ref(hash))?
        .into_iter()
        .flatten()
        .next())
}

pub fn batch(hashes: &[ActionHash], options: &GetOptions) -> ExternResult<Vec<Option<Record>>> {
    let inputs = hashes
        .iter()
        .map(|h| GetInput::new(h.clone().into(), options.clone()))
        .collect();
    HDK.with(|h| h.borrow().get(inputs))
}

/// Many records in two host calls at most: whatever is held here, then the rest.
pub fn records(hashes: &[ActionHash]) -> ExternResult<Vec<Option<Record>>> {
    let mut out = batch(hashes, &GetOptions::local())?;
    let missing: Vec<usize> = (0..out.len()).filter(|&i| out[i].is_none()).collect();
    if missing.is_empty() {
        migrate_origin::prepare(&out);
        return Ok(out);
    }
    let wanted: Vec<ActionHash> = missing.iter().map(|&i| hashes[i].clone()).collect();
    for (i, found) in missing
        .into_iter()
        .zip(batch(&wanted, &GetOptions::network())?)
    {
        out[i] = found;
    }
    migrate_origin::prepare(&out);
    Ok(out)
}

pub fn decode(record: &Record) -> ExternResult<Option<Message>> {
    if !is_type(record.action(), UnitEntryTypes::Message)? {
        return Ok(None);
    }
    record
        .entry()
        .to_app_option::<Message>()
        .map_err(|e| wasm_error!(e))
}

type Place = sp_paging::Place<ActionHash>;

/// A stretch of messages, and the rows that belong between them.
struct Stretch {
    found: Vec<(Place, (Record, Message))>,
    next: Option<Place>,
    missing: u32,
}

/// One page, oldest first, with edits applied, pins marked, a system row for each leave (web's
/// "… left the group.") and a row for each call (ADR 0051). Deleted messages are gone with
/// their link; those written while their author was out of the chat don't count (ADR 0045).
pub fn page(chat: &Chat, input: &OlderInput) -> ExternResult<OlderPage> {
    let count = sp_paging::size(input.limit);
    let before = input
        .before
        .as_ref()
        .map(|b| (b.at.as_micros(), b.id.clone()));
    let deleted = own::deleted()?;
    let stretch = stretch(before.as_ref(), &deleted, count)?;
    let edits: BTreeMap<ActionHash, String> =
        all::<Edit>(UnitEntryTypes::Edit, LinkTypes::Edits, MESSAGES)?
            .into_iter()
            .map(|f| (f.entry.message, f.entry.body))
            .collect();
    let pinned = pins::pinned(chat)?;
    let mut messages = Vec::new();
    for ((_, id), (r, mut m)) in stretch.found {
        if !chat
            .roster
            .in_at(&migrate_origin::author(&r), migrate_origin::time(&r))
        {
            continue;
        }
        if let Some(body) = edits.get(&id) {
            m.body.clone_from(body);
        }
        messages.push((r, m));
    }
    let mut views = with_quotes(messages, &deleted)?;
    for v in &mut views {
        v.edited = edits.contains_key(&v.id);
        v.pinned = pinned.contains_key(&v.id);
    }
    // Leaves and calls go in the page whose stretch of time they fall in.
    let rows = leaves(chat).chain(calls::rows(chat)?).filter(|v| {
        let place = (v.created_at.as_micros(), v.id.clone());
        before.as_ref().is_none_or(|b| place < *b)
            && stretch.next.as_ref().is_none_or(|n| place >= *n)
    });
    views.extend(rows);
    views.sort_by(|a, b| (a.created_at, &a.id).cmp(&(b.created_at, &b.id)));
    let mut next = stretch.next;
    // The rows count too; what no longer fits opens the next page.
    let extra = views.len().saturating_sub(count);
    if extra > 0 {
        views.drain(..extra);
        next = views
            .first()
            .map(|v| (v.created_at.as_micros(), v.id.clone()));
    }
    Ok(OlderPage {
        messages: views,
        next: next.map(|(at, id)| Before {
            at: Timestamp::from_micros(at),
            id,
        }),
        missing: stretch.missing,
    })
}

/// The newest page.
pub fn list(chat: &Chat) -> ExternResult<Vec<MessageView>> {
    Ok(page(chat, &OlderInput::default())?.messages)
}

fn leaves(chat: &Chat) -> impl Iterator<Item = MessageView> + '_ {
    chat.leaves.iter().map(|f| MessageView {
        id: f.hash.clone(),
        author: f.author.clone(),
        body: String::new(),
        created_at: f.at,
        reply_to: None,
        kind: "system".into(),
        edited: false,
        pinned: false,
        attachments: Vec::new(),
        call: None,
    })
}

/// The `count` newest messages before `before`, the caller's own among them even before the
/// network lists them.
fn stretch(
    before: Option<&Place>,
    deleted: &BTreeSet<ActionHash>,
    count: usize,
) -> ExternResult<Stretch> {
    let own: BTreeMap<ActionHash, Record> = own::messages()?
        .into_iter()
        .filter(|r| !deleted.contains(r.action_address()))
        .map(|r| (r.action_address().clone(), r))
        .collect();
    let links = migrate_origin::get_links_except(
        LinkQuery::try_new(anchor()?, LinkTypes::Messages)?,
        GetStrategy::default(),
        |target| {
            let message = target.clone().into_action_hash();
            message.is_some_and(|h| deleted.contains(&h) || own.contains_key(&h))
        },
    )?;
    let links: Vec<Place> = links
        .into_iter()
        .filter_map(|l| Some((l.timestamp.as_micros(), l.target.into_action_hash()?)))
        .collect::<BTreeSet<_>>()
        .into_iter()
        .collect();
    migrate_origin::prepare(&own.values().cloned().map(Some).collect::<Vec<_>>());
    let mut fetch = count;
    loop {
        let pick = sp_paging::pick(&links, before.map(|b| b.0), fetch);
        let read = records(&pick.wanted)?;
        let missing = read.iter().filter(|r| r.is_none()).count();
        let mut found = Vec::new();
        for r in read.into_iter().flatten().chain(own.values().cloned()) {
            if let Some(m) = decode(&r)? {
                let place = (
                    migrate_origin::time(&r).as_micros(),
                    r.action_address().clone(),
                );
                found.push((place, (r, m)));
            }
        }
        if let Some(page) = sp_paging::cut(found, before, pick.rest, count) {
            return Ok(Stretch {
                found: page.items,
                next: page.next,
                missing: u32::try_from(missing).unwrap_or(u32::MAX),
            });
        }
        fetch = fetch.saturating_mul(2);
    }
}

fn with_quotes(
    messages: Vec<(Record, Message)>,
    deleted: &BTreeSet<ActionHash>,
) -> ExternResult<Vec<MessageView>> {
    let mut quotes: BTreeMap<ActionHash, ReplyRef> = messages
        .iter()
        .map(|(r, m)| {
            let id = r.action_address().clone();
            let quote = ReplyRef {
                id: id.clone(),
                author: Some(migrate_origin::author(r)),
                preview: m.preview(),
                deleted: false,
            };
            (id, quote)
        })
        .collect();
    let outside: BTreeSet<ActionHash> = messages
        .iter()
        .filter_map(|(_, m)| m.reply_to.clone())
        .filter(|parent| !quotes.contains_key(parent))
        .collect();
    for parent in outside {
        let quote = quote_of(&parent, deleted)?;
        quotes.insert(parent, quote);
    }
    Ok(messages
        .into_iter()
        .map(|(r, m)| MessageView {
            id: r.action_address().clone(),
            author: migrate_origin::author(&r),
            created_at: migrate_origin::time(&r),
            reply_to: m.reply_to.and_then(|p| quotes.get(&p).cloned()),
            body: m.body,
            kind: "text".into(),
            edited: false,
            pinned: false,
            attachments: m.attachments,
            call: None,
        })
        .collect())
}

/// The quote for an original outside the page: older than it, or deleted.
fn quote_of(parent: &ActionHash, deleted: &BTreeSet<ActionHash>) -> ExternResult<ReplyRef> {
    let mut quote = ReplyRef {
        id: parent.clone(),
        author: None,
        preview: String::new(),
        deleted: deleted.contains(parent),
    };
    let Some(Details::Record(details)) = get_details(parent.clone(), GetOptions::default())? else {
        return Ok(quote);
    };
    quote.author = Some(migrate_origin::author(&details.record));
    quote.deleted |= !details.deletes.is_empty();
    if !quote.deleted {
        if let Some(m) = decode(&details.record)? {
            quote.preview = m.preview();
        }
    }
    Ok(quote)
}
