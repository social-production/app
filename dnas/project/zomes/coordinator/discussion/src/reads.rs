//! Reading the chat: the newest linked messages plus the caller's own, with reply quotes.

use std::collections::{BTreeMap, BTreeSet};

use discussion_integrity::{is_message, ChatMessage, LinkTypes};
use hdk::prelude::*;
use sp_attachment::preview_text;
use sp_core::chat::preview;

use crate::report_links::Seen;
use crate::{
    anchor, edits, media, own, takedown, Before, MessageView, OlderInput, OlderPage, ReplyRef,
};

/// One record: the local copy first (messages never change once written), then the network.
pub fn record(hash: &ActionHash) -> ExternResult<Option<Record>> {
    Ok(records(std::slice::from_ref(hash))?
        .into_iter()
        .flatten()
        .next())
}

fn batch(hashes: &[ActionHash], options: &GetOptions) -> ExternResult<Vec<Option<Record>>> {
    let inputs = hashes
        .iter()
        .map(|h| GetInput::new(h.clone().into(), options.clone()))
        .collect();
    HDK.with(|h| h.borrow().get(inputs))
}

/// Many records in two host calls at most: whatever is held here, then the rest.
fn records(hashes: &[ActionHash]) -> ExternResult<Vec<Option<Record>>> {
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

pub(crate) fn decode(record: &Record) -> ExternResult<Option<ChatMessage>> {
    if !is_message(record.action())? {
        return Ok(None);
    }
    record
        .entry()
        .to_app_option::<ChatMessage>()
        .map_err(|e| wasm_error!(e))
}

type Place = sp_paging::Place<ActionHash>;
type Stretch = sp_paging::Page<ActionHash, (Record, ChatMessage)>;

/// One page, oldest first, each message with its newest edit (ADR 0151). Deleted ones are gone
/// with their link. A space's photos and edits (`media`, `title`, `edit…`) are not among them.
pub fn page(input: &OlderInput) -> ExternResult<OlderPage> {
    let count = sp_paging::size(input.limit);
    let before = input
        .before
        .as_ref()
        .map(|b| (b.at.as_micros(), b.id.clone()));
    // What moderators removed comes with the same read (ADR 0184), so a chat with nothing
    // removed costs no more than before.
    let kinds = [LinkTypes::ChatMessages, LinkTypes::Takedowns].try_into_filter()?;
    let links =
        migrate_origin::get_links(LinkQuery::new(anchor()?, kinds), GetStrategy::default())?;
    let (links, gone) = without_removed(links)?;
    if gone.space {
        return Ok(OlderPage {
            messages: Vec::new(),
            next: None,
            missing: 0,
        });
    }
    // Never looked up: the seed has erased them, and asking others would fetch them back.
    let mut deleted = own::deleted()?;
    deleted.extend(gone.items.iter().cloned());
    let (edit_links, links): (Vec<Link>, Vec<Link>) = links.into_iter().partition(edits::is_edit);
    let (page, missing) = stretch(links, before.as_ref(), &deleted, count)?;
    let messages: Vec<(Record, ChatMessage)> = page.items.into_iter().map(|(_, rm)| rm).collect();
    let authors = messages
        .iter()
        .map(|(r, _)| (r.action_address().clone(), migrate_origin::author(r)))
        .collect();
    let edited = edits::newest(&edit_links, &authors)?;
    let mut views = with_quotes(messages, &deleted, &gone.items)?;
    for view in &mut views {
        if let Some((m, at)) = edited.get(&view.id) {
            view.body.clone_from(&m.body);
            view.attachments.clone_from(&m.attachments);
            view.edited_at = Some(*at);
        }
    }
    let from = page.next.as_ref();
    let here = gone.notes.into_iter().filter(|v| {
        let place = (v.created_at.as_micros(), v.id.clone());
        before.as_ref().is_none_or(|b| place < *b) && from.is_none_or(|n| place >= *n)
    });
    views.extend(here);
    views.sort_by(|a, b| (a.created_at, &a.id).cmp(&(b.created_at, &b.id)));
    Ok(OlderPage {
        messages: views,
        next: page.next.map(|(at, id)| Before {
            at: Timestamp::from_micros(at),
            id,
        }),
        missing,
    })
}

/// What a moderator removed from this chat: the messages, and what stands in their place.
struct Gone {
    /// The whole space is.
    space: bool,
    items: BTreeSet<ActionHash>,
    notes: Vec<MessageView>,
}

/// The chat's links without the removed messages', and what was removed.
fn without_removed(links: Vec<Link>) -> ExternResult<(Vec<Link>, Gone)> {
    let kind: ScopedLinkType = LinkTypes::Takedowns.try_into()?;
    let (pointers, links): (Vec<Link>, Vec<Link>) = links
        .into_iter()
        .partition(|l| l.link_type == kind.zome_type);
    let pointers: Vec<Seen> = pointers.into_iter().map(Seen::from).collect();
    let items = takedown::standing(&pointers)?;
    let mut notes = Vec::new();
    for l in &links {
        // Edits have a tag; the message itself has none.
        let Some(id) = l.target.clone().into_action_hash() else {
            continue;
        };
        if l.tag.0.is_empty() && items.contains(&id) {
            notes.push(MessageView {
                id,
                author: l.author.clone(),
                body: String::new(),
                created_at: l.timestamp,
                reply_to: None,
                attachments: Vec::new(),
                edited_at: None,
                removed: true,
            });
        }
    }
    let space = items.contains(&anchor()?);
    Ok((
        links,
        Gone {
            space,
            items,
            notes,
        },
    ))
}

/// The newest page.
pub fn list() -> ExternResult<Vec<MessageView>> {
    Ok(page(&OlderInput::default())?.messages)
}

/// The `count` newest messages before `before`, the caller's own among them even before the
/// network lists them, and how many nobody could be found for.
fn stretch(
    links: Vec<Link>,
    before: Option<&Place>,
    deleted: &BTreeSet<ActionHash>,
    count: usize,
) -> ExternResult<(Stretch, u32)> {
    let photos = own::not_comments()?;
    let own: BTreeMap<ActionHash, Record> = own::messages()?
        .into_iter()
        .filter(|r| !deleted.contains(r.action_address()) && !photos.contains(r.action_address()))
        .map(|r| (r.action_address().clone(), r))
        .collect();
    let links: Vec<Place> = links
        .into_iter()
        .filter(|l| !media::is_media(l))
        .filter_map(|l| Some((l.timestamp.as_micros(), l.target.into_action_hash()?)))
        .filter(|(_, h)| !deleted.contains(h) && !own.contains_key(h))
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
            return Ok((page, u32::try_from(missing).unwrap_or(u32::MAX)));
        }
        fetch = fetch.saturating_mul(2);
    }
}

fn with_quotes(
    messages: Vec<(Record, ChatMessage)>,
    deleted: &BTreeSet<ActionHash>,
    removed: &BTreeSet<ActionHash>,
) -> ExternResult<Vec<MessageView>> {
    let mut quotes: BTreeMap<ActionHash, ReplyRef> = messages
        .iter()
        .map(|(r, m)| {
            let id = r.action_address().clone();
            let quote = ReplyRef {
                id: id.clone(),
                author: Some(migrate_origin::author(r)),
                preview: preview_of(m),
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
        let quote = if removed.contains(&parent) {
            ReplyRef {
                id: parent.clone(),
                author: None,
                preview: String::new(),
                deleted: true,
            }
        } else {
            quote_of(&parent, deleted)?
        };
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
            attachments: m.attachments,
            edited_at: None,
            removed: false,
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
            quote.preview = preview_of(&m);
        }
    }
    Ok(quote)
}

/// What a quote shows: the text, else "Photo" or the file's name (web's `_message_preview`).
fn preview_of(m: &ChatMessage) -> String {
    let first = m.attachments.first();
    preview(&preview_text(
        &m.body,
        first.map(|a| (a.kind.as_str(), a.name.as_str())),
    ))
}
