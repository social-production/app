# M4 — Talk (plan, 2026-10-19)

People talk where the work happens: a chat in every project, discussion threads, direct
messages, and in-app notifications. The reasoning for the chat is in ADR 0038.

## M4a — project chat (this batch)
- **project DNA, new `discussion` zome** (integrity + coordinator), separate from
  `project_integrity` so talk can change without touching membership and governance rules:
  - `ChatMessage { body, reply_to }`: 1–4,000 characters (`sp_core::chat`); `reply_to` cites
    another chat message (web's `parent_id`).
  - `ChatMessages` link: the "chat" anchor → a message, made by the message's author.
  - Never edited (web's project chat has no edit). Only the author deletes; deleting removes the
    link and the entry.
- **API:** `post_message { body, reply_to }`, `delete_message(id)`, `list_messages()` → the
  newest 200, oldest first, each with its reply quote (author, first 120 characters, or
  "deleted"). Reads merge the network with the caller's own chain, so your own message and
  deletion show at once.
- **Who may post:** anyone signed in, as on web (open membrane, ADR 0006).
- **Live updates:** the UI polls every 5 s while the chat tab is visible, every 45 s otherwise.
- **UI from web:** ProjectChatTab and LiveChatPanel (text, day dividers, author runs, reply
  quotes with jump-to-original, the bubble menu with View profile / Reply / Copy / Delete, the
  growing composer, Enter to send on desktop), ConfirmHost for "Delete this message?", and the
  immersive phone layout (top bar and bottom nav hide while the chat is open).
- **Tests:** `sp_core::chat` units; scenarios `tests/scenarios/tests/discussion.rs` (a non-member
  posts and reads, replies carry quotes, own writes show at once, blank/long/bad-reply rejected,
  only the author deletes and the reply then quotes "Deleted message").

## M4b — discussion (next)
`Thread`, `Post`, `Comment`, `Reaction` in the same `discussion` zome (web's threads, posts and
their comments and votes), with the feed index picking up threads.

## M4c — direct messages
The conversation DNA (clone per chat, listed participants only), `Message` and attachment refs,
private read markers and pins (DOMAIN_MODEL.md), web's MessagesPage. First part as built below
("M4c as built").

## M4d — notifications (first part built 2026-10-21, see "M4d as built")
Derived on each device from signals and new links (DOMAIN_MODEL.md "Not on the DHT"), including
chat mentions and replies.

## M4a as built (2026-10-19)
- `dnas/project/zomes/{integrity,coordinator}/discussion`, registered in `dnas/project/dna.yaml`.
  Holochain routes a delete op to the zome of the deleted entry, so `project_integrity`'s "never
  deleted" rule doesn't touch chat deletes.
- Reads fetch message records local-first in one batched `get` (messages never change), then
  the network for what's missing. Quotes for originals outside the page use `get_details` to
  tell "older" from "deleted".
- UI: `components/chat/{ChatPanel,ChatBubble,ChatComposer}.svelte` with `chatFormat.ts`
  and `chatViewport.ts`; `components/overlay/ConfirmDialog.svelte`;
  `features/projects/{ProjectChat.svelte,chatState.svelte.ts}`; the Chat tab in ProjectDetail
  (mounted on first open, as web lazy-loads it; the action dock hides on that tab, as on web);
  `stores/chatChrome.svelte.ts` for the immersive phone layout. Styles: `styles/chat.css` and
  `styles/confirm.css` from PORTS.
- Differences from web, for now: no photos or files (blob storage is an open question,
  DOMAIN_MODEL.md), no @mentions (people search arrives with notifications), no reports (M5),
  no unread marker or linked-chats list (M4c/M4d). Links in messages are plain URL links; web's
  internal-path and mention links come with those features. A deleted message with replies leaves
  no "Deleted message" bubble; its replies quote "Deleted message" instead (ADR 0038). Paused
  accounts get the read-only composer, but the network doesn't enforce it yet.

## M4c as built (2026-10-20, first part; ADR 0043)
- `dnas/conversation/zomes/{integrity,coordinator}/messages`, registered in
  `dnas/conversation/dna.yaml`; seed and limit rules in `sp_core::conversation`.
- Chat clone API: `start_chat { members, title }` (creator only), `post_message`,
  `delete_message`, `list_messages` (the project chat's shape), `summary` (kind, creator,
  members, group name, last message, unread), `mark_read`. Inbox (base cell): `send_invite
  { to, seed }`, `inbox()`.
- UI: `features/messages/{MessagesPage,ConversationView}.svelte` + `inboxState.svelte.ts`;
  `components/messages/{ComposeMessageSheet,SuggestionList,ChatRow}.svelte`; the profile's
  Message button (`features/people/MessageButton.svelte`); `services/messages.ts`;
  `holo/cells.ts` `conversationCell`/`newChatSeed`. The chat state moved to
  `components/chat/chatState.svelte.ts` with a `ChatSource`, shared with the project chat.
  Styles: `styles/messages.css` (PORTS: MessagesPage, ComposeMessageSheet, SuggestionList,
  PageHeader).
- Tests: `sp_core::conversation` units; scenario `tests/scenarios/tests/messages.rs`.
- Not yet (next M4c parts, from web): group options
  (rename, add/remove members, leave), the chat menu (pin/mute/delete chat), message edits,
  pins, attachments, calls, "seen" receipts.

## M4c as built (2026-10-20, second part: the Public tab; ADR 0044)
- No zome changes. `services/publicChats.ts` `myProjectChats()`: project clones on this node
  (`holo/cells.ts` `clonedSeeds`), read by seed (`services/chat.ts` `ProjectRef`), kept when
  you're a member or wrote there;
  title and member count from `get_project`, last message and unread from `list_messages`.
- Read marks for project chats are per person and project in `localStorage`
  (`markProjectChatRead`), written from Messages and from the project's Chat tab
  (`features/projects/detail/ProjectChat.svelte`, web's `LinkedChatReadMarker`).
- UI: Personal/Public tabs in `features/messages/MessagesPage.svelte` (unread badges on both),
  `publicState.svelte.ts`, `PublicChatView.svelte` (`?project=<seed>`, header "Project chat · N
  members"); `ChatRow` takes web's `chat-kind` label ("Project").
- Tests: `tests/e2e/public-chats.mjs` (two new accounts, so it can run live).
- Not yet: the members panel behind the count, the chat menu (pin/mute/hide), events.

## M4c as built (2026-10-20, third part: group options, edits, pins; ADR 0045)
- **Integrity change** (conversation DNA): `Invite`/`Title` gain `by` (the author's manager
  citation); new `Removal`, `Leave`, `Edit`, `Pin` entries and links, and a private `Prefs`.
  Rules in `dnas/conversation/zomes/integrity/messages/src/{chat,rights}.rs`; who counts when
  in `sp_core::roster` (unit-tested).
- Coordinator: `people.rs` (replays the roster, finds the caller's citations), `group.rs`
  (`start_chat`, `rename_group`, `add_member`, `remove_member`, `leave`), `pins.rs` (`pin_message`,
  `pins`), `summary.rs` (`summary` now with manager, member, can_pin, pinned, muted, hidden;
  `mark_read`, `set_prefs`), `edit_message` in `lib.rs`; `list_messages` adds `kind`
  ("system" rows for leaves), `edited`, `pinned`.
- UI: `components/messages/{ChatMenu,ChatMarks,GroupInfoSheet,PinBar}.svelte`, `ChatRow`
  (right-click / 450 ms long press), `components/chat/BubbleMenu.svelte` (Pin, Edit), the
  composer's edit mode, "left the group" lines; `features/messages/ChatMenus.svelte` (web's
  chat menu + the leave confirm); project-chat pin/mute/delete in `services/publicChats.ts`
  (browser storage, like their read marks).
- Tests: `sp_core::roster` units; scenario `tests/scenarios/tests/groups.rs`; browser
  `tests/e2e/group-options.mjs` (three new accounts, can run live).
- Not yet: attachments, calls, "seen" receipts, the project members panel, toasts, events.

## M4d as built (2026-10-21, first part: project notifications; ADR 0046)
- No integrity change. Directory coordinator: `find_listing(seed)` (`listings.rs` `by_seed`),
  checked in scenario `projects.rs` `only_the_creator_updates_a_listing`.
- Kinds (web-backend's recipients and wording): `prj-phase-vote`, `prj-phase-done`, `reply`
  (project chat). Derivation in `ui/src/lib/domain/notifications.ts`; reads and the browser
  read marks in `services/notifications.ts`; the bell's state in `stores/notifications.svelte.ts`,
  refreshed by `features/shell/AppShell.svelte` (30 s, visible pages only).
- UI: `features/notifications/NotificationsPage.svelte` (web's page, "Mark all read"),
  `components/cards/NotificationCard.svelte` (web's card, project kinds), the count badge on the
  top bar's and bottom nav's bell, `FeedSurface` gains web's `compact`/`clampExcerpts` and an
  optional `href`. Project pages take web's `?tab=`, `?comment=` (Chat tab) and
  `?open=vote&voteTarget=` (opens the Vote sheet; `VoteDock` `reveal`). Styles ported to
  `styles/notifications.css`.
- Tests: browser `tests/e2e/notifications.mjs` (dev founders: replies both ways, a vote opened
  from its card, the phase change card, Mark read / Mark all read and the bell).
- Not yet: mentions (no @mentions in chat), DM/group activity (web sends none either), web's
  other kinds, notification settings, scrolling to the linked chat message.

## M4d as built, second part (2026-10-23: @mentions and linked messages; ADR 0047)
- UI only, no zome change. Composer: `components/chat/MentionMenu.svelte` (web's, styles ported
  to `styles/chat.css`; key tags for shared names in `additions.css`), `mentions.ts` (web's
  `activeMention`/`insertMention`), `ChatComposer` `mentionSearch`. Bubbles: `chatFormat.ts`
  `bodyParts` gains mention parts, `ChatBubble` links them through `mentionAgent`.
- Ranking: `domain/mentions.ts` (`rankMentions`, `mentionTarget`); per chat view
  `components/chat/mentionSource.svelte.ts` (`MentionSource`), fed by `services/messages.ts`
  `mentionPool`. Wired in `features/projects/detail/ProjectChat.svelte`,
  `features/messages/ConversationView.svelte` and `PublicChatView.svelte`.
- Notifications: kind `mention` in `domain/notifications.ts` (`subject` project or thread;
  `chatMentionNotifications` for direct and group chats); `services/notifications.ts` reads
  your chats too. Also fixed: "Mark all read" pressed before the list loaded forgot the cards
  read one by one.
- `?comment=<id>`: `ChatPanel` `highlighted` centres and marks the message (`.highlighted`);
  `onWrote` drops it and the parameter (`ProjectDetail` `clearCommentLink`).
- Tests: browser `tests/e2e/mentions.mjs` (two new accounts, can run live: project chat, then a
  group chat).
- Not yet: follow circles in the ranking (no follows yet). Internal-path links came on
  2026-10-23 (PR #30: `chatFormat.ts` `bodyParts`, `withoutRawPaths`).

## M4c as built, fourth part (2026-10-23: read receipts in direct chats; ADR 0048)
- Conversation integrity: public `Seen { at, invite }` (direct chats only, author in the chat),
  linked under `messages` (`Seens`). Coordinator `receipts.rs`: `mark_read` writes one next to
  the private `ReadMark`; `peer_read_at()` reads the other person's newest.
- UI: `ConversationView` reads `peer_read_at` with each load (direct chats);
  `chatFormat.ts` `withReceipts` sets `ChatLine.receipt`; `ChatBubble` shows web's ✓ / ✓✓.
- Tests: scenario `tests/scenarios/tests/receipts.rs`, a "no receipts in groups" check in
  `messages.rs`; browser `tests/e2e/messages.mjs` (✓ then ✓✓, none in the group).

## M4c as built, fifth part (2026-10-24: photos and files in direct and group chats; ADR 0049)
- Rules: new crate `crates/sp_attachment` (web-backend's limits: photos JPEG/PNG/WebP ≤1 MB,
  files ≤10 MB, no videos, ≤10 per message, 1 MB parts, "Photo"/file-name previews). Not in
  `sp_core`, whose changes alter every DNA's hash.
- Conversation integrity: public `Chunk { bytes, invite }` (≤1 MB, author in the chat);
  `Message.attachments` (`kind`, `name`, `mime`, `size`, `chunks`), each part a `Chunk` by the
  message's author, as many as the size needs; the body may be empty beside attachments. A
  message's author may delete its parts.
- Coordinator `files.rs`: `upload_chunk`, `get_chunk`; `post_message` takes `attachments`;
  `delete_message` deletes the parts too; previews (list row, pins, quotes) via
  `Message::preview` / `MessageView::preview`.
- UI: `services/attachments.ts` (`uploadFiles`, `attachmentBlob`);
  `components/chat/{attachmentLimits.ts (web's), composerFiles.svelte.ts, AttachButtons.svelte}`
  in `ChatComposer`; photo row, file bubbles and footers in `ChatBubble`; `ChatState.fileUrl`
  (object URLs per chat view); `components/overlay/PhotoViewer.svelte` + `zoomPan.svelte.ts`
  (styles `photo-viewer.css` from PORTS). Only `ConversationView` passes `file`, so project
  chats stay text-only until the next project-DNA integrity change.
- Tests: scenario `tests/scenarios/tests/attachments.rs`; browser `tests/e2e/attachments.mjs`
  (two new accounts, can run live).

## M4c as built, sixth part (2026-10-24: voice calls in direct chats; ADR 0050)
- **UI only, no zome change.** Signalling is Holochain 0.7's direct signals on the inbox cell:
  `holo/signals.ts` (`acceptSignals` grants once per agent and device, `sendSignal`,
  `onSignal`), relayed from every socket by `holo/connection.ts` `onDirectSignal`.
  `services/calls.ts` is web's call socket: JSON envelopes, accepted only from the other member
  of one of your direct chats.
- Ported from `web/src/lib/calls/*`: `features/calls/CallHost.svelte` (root layout),
  `callSession.svelte.ts` + `callSignals.ts` (web's `session.ts`), `components/calls/
  CallControls.svelte`, `services/callMedia.ts`, `services/callTones.ts`; `styles/calls.css`
  (PORTS). The direct chat header's phone button (`ConversationView.svelte`) asks through
  `stores/callRequest.svelte.ts`.
- App-only: the callee's device answers an invite with `ringing`; without it in 15 s the
  caller sees "Not available right now".
- Tests: `tests/e2e/calls.mjs` (two new accounts, can run live; Chromium's fake microphone,
  set in `tests/e2e/lib.mjs`).
- Not yet: the "Voice call · 4:12" / "Missed call" lines in the chat (needs a message kind in
  the conversation DNA: next integrity change).
  (Done in the seventh part.)

## M4c as built, seventh part (2026-10-24: call lines in direct chats; ADR 0051)
- **Integrity change (conversation DNA only):** a public `Call` entry + `Calls` link; rules in
  `crates/sp_call` (`check_call`, `first_per_call`). Coordinator `calls.rs`: `log_call` (a
  no-op once a line for that call is seen) and the call rows `list_messages` returns
  (`kind: "call"`, `call: { outcome, seconds }`), one per call id, oldest report first.
- UI: `chatFormat.ts` `callLineText` (web's), `components/chat/ChatNote.svelte` (call and
  leave lines), `CallSession.logLine` (web's `logFinishedCall`), `services/messages.ts`
  `logChatCall`.
- Tests: scenario `calls` (two reports, one line; bad outcomes refused; unread and preview);
  `tests/e2e/calls.mjs` checks "Call declined", one "Voice call · 0:0X" on both phones, then
  "No answer".
