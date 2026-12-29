# 0205. Pages open whole: one loading animation, then everything at once

Status: accepted (2026-12-29). No DNA hash change, no reset. Replaces the parts of
[0202](./0202-show-what-is-known.md) that showed a page bit by bit: grey bars for names, link votes in steps,
chats and notifications as they come, posts before their comments.

## Problem
The owner, 28 Dec 2026: "the whole page should load before anything displays, I dont like half a job and glitch
fixing later. Should be some sort of animation so people know the content is loading", and "we need to get this
speed up to scratch". Early users are mostly in the US, the server stays there. The aim: a page opened for the
first time is complete in under 2 s on an ordinary phone, and one seen before shows whole at once.

## Decision
- **The gate** (`stores/pageGate.svelte.ts`, `components/loading/PageGate.svelte`, `TabGate` for a tab). A page opens
  behind the app's logo in its green tile, pulsing, with three dots; the top and bottom bars stay. It shows
  once nothing it asked for is still being read (50 ms of quiet), no part of it says it is loading, and its
  first pictures are drawn. After 20 s it opens without what is missing, and that part doesn't come in
  afterwards: its reads are given up. Openings are counted, so going back before a page has
  shown is one too. Long lists show their first screenful, more on scrolling.
- **What the page waits for** is counted where every call passes (`holo/calls.ts`, `holo/pageReads.ts`), so a new page needs
  nothing of its own. A background task's reads don't count.
- **Names** are read before what they belong to shows. Somebody who can't be found is "Someone", and stays so
  until the next opening.
- **Kept answers** (`holo/keptAnswers.ts`): an answer the device has is given at once, and asked for again once the
  page shows. If anything changed the page changes in one go, never under a finger or while somebody types.
  A write in a space forgets what was kept of it. In memory everything is kept; on the device only what `holo/calls.ts` lists by name:
  a commons space's page as anyone sees it, and who people are. Private communities, their events and
  proposals, and chats are networks of their own (ADR 0061, 0068, 0126) and are never on that list's side; nor are requests, loans,
  payments and invites. Signing out or using another account forgets all of it, and refuses what was asked before (`tests/ui/keptAnswers.test.mjs`, `tests/e2e/left-behind.mjs`).
- **Read ahead** (`services/readAhead.ts`): once the page is whole and still, the pages behind the first three cards on screen
  are read one at a time, and the one under a finger or mouse at once. Not with Save-Data, not signed out.
- **The background waits its turn**: the bell, the rail, unread counts and the map's code start after the
  page is whole, a few hundred ms apart, and after 20 s at the latest. Incoming calls, message signals and
  being reachable never wait. While a page opens, background tasks under way read two things at a time instead of
  eight, and never hold up a space the page itself lists.

What made it faster:
- **Reading your own chain** (`vendor/holochain_state`, `vendor/README.md`): Holochain read all of a person's records, with
  their contents, for every question a zome asks of them, mostly to learn who is calling. It now reads only the
  kinds asked for. `get_project` took 113 ms and takes 36, `list_plans` 275 and 87 (medians, 42 spaces).
- **Within one call** the zomes remember what they read (coordinators only): who is a member, the open vote, the plan.
- **Fewer files**: the code every page needs is one file; 19 files at the start instead of 137.
- **The browser is let in from `index.html`**, before the app's own code has run.
- **One question instead of many** for the notifications, chats and lists of spaces (`glance`, ADR 0163).

## Tests
`tests/e2e/whole-pages.mjs` watches nine pages frame by frame at 360, 390 and 1920 px, with every answer held back
0.1 to 1 s: opened first, opened again, and tapped to. It fails when anything shows before the page is whole, when a word,
name or picture comes, goes or moves afterwards, and when a page asks more questions than it did.

## Measured
MEASURED
