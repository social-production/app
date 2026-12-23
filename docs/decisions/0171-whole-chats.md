# 0171. Every chat reads back to its first message

Status: **accepted** (2026-12-23; owner: "should always absolutely be able to scroll to complete top of messages").

## Context
`list_messages` hands over the newest 200 messages (`sp_core::chat::PAGE_MAX`), and nothing could ask for the rest. Older messages were still kept, but nobody could see them: not by scrolling, from a pin or a quote, under a long thread, or in a saved copy (ADR 0169).

## Decision
- **`older_messages { before, limit }`** in both chat zomes (the conversation DNA's `messages`, the project DNA's `discussion`). It answers `{ messages, next, missing }`: `next` is what to ask for after this page and is `None` at the chat's start; `missing` counts messages nobody online has. `list_messages` is now its first page, so older apps keep working.
- **Pages are cut by the messages' own times** (`crates/sp_paging`). The links that list messages are written a moment after them, so a page keeps only what is newer than everything it didn't fetch. No message is skipped or repeated at an edge.
- **`sp_paging` is a crate for coordinators only.** `sp_core` can't change without changing every DNA's hash.
- **Scrolling up** reads the page before when the top is about a screen away, with its photos first, and keeps what you are looking at in place (`chatHistory`, `chatScrollBack`). The newest page is still read every 5 s and joined to what you read back.
- **A pin, quote or link to an old message** reads back until it is there. The chat's page (photos, files, links) and long comment threads read everything.
- **Guests** may call it on public project chats, as they may `list_messages`.

## Consequences
- Coordinators, gateway and UI only. No DNA hash changes.
- Each page reads the chat's whole list of links again (Holochain 0.7 links can't be paged), so reading back through many thousands of messages slows down with the chat's length. Saving a copy asks for 1,000 at a time.
- Someone else's edit, or their deleting a message, shows in the older part only when the chat is opened again. Your own show at once.
- Unread counts still stop at the newest page: "200" means 200 or more.
