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
  Every part of the page is told (`stores/returns.ts` `showNews`), so a part that reads its own data must register with `onPull` or `onReturn`, or it goes on showing what was kept.
  A write in a space forgets what was kept of it. In memory everything is kept; on the device only what `holo/calls.ts` lists by name:
  a commons space's page as anyone sees it, who people are, and whom you blocked, which every page needs. Private communities, their events and
  proposals, and chats are networks of their own (ADR 0061, 0068, 0126): nothing from them is written, nor are
  requests, loans, payments and invites. A person is kept by themselves, never with whom they were asked about. Signing out or using another account forgets all of it, and refuses what was asked before (`tests/ui/keptAnswers.test.mjs`, `tests/e2e/left-behind.mjs`).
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
- **Within one call** the zomes remember what they read (coordinators only): who is a member, the open vote, the plan. Every zome writes through
  the `acting` crate, which forgets it at the first write; `tests/scenarios/tests/chain_reads.rs` asks a real chain
  about 2,000 questions both ways and finds the same.
- **Fewer files**: the code every page needs is one file; 19 files at the start instead of 137.
- **The browser is let in from `index.html`**, before the app's own code has run.
- **One question instead of many** for the notifications, chats and lists of spaces (`glance`, ADR 0163).

## Tests
`tests/e2e/whole-pages.mjs` watches nine pages frame by frame at 360, 390 and 1920 px, with every answer held back
0.1 to 1 s: opened first, opened again, and tapped to. It fails when anything shows before the page is whole, when a word,
name or picture comes, goes or moves afterwards, and when a page asks more questions than it did.

## Measured
A local seed (release build), Chromium at 390 × 844 with the CPU four times slower, 50 ms there and back and
10/3 Mbit/s; main and this in turn on a quiet machine, five runs each: median (worst), in seconds until nothing
on the page changes any more, unread counts left out. "First time" keeps the app's code and forgets every answer.

| 42 spaces | first time: before | after | tapped 9 s after the start: before | after |
|---|---|---|---|---|
| Feed | 8.9 (19.7) | 2.5 (2.7) | | |
| Project | 3.0 (4.3) | 2.3 (2.5) | 1.1 (1.2) | 1.3 (1.4) |
| Its links | 4.3 (4.4) | 2.5 (2.7) | 1.7 (2.0) | 1.5 (1.5) |
| Post | 2.6 (3.3) | 2.2 (2.3) | 1.1 (1.1) | 1.0 (1.1) |
| Thread | 2.7 (2.8) | 2.2 (2.5) | 0.9 (1.1) | 0.9 (1.0) |
| Messages | 3.8 (5.2) | 2.3 (2.6) | 1.0 (1.2) | 0.3 (0.3) |
| A chat | 4.1 (4.5) | 2.8 (3.2) | 1.4 (1.6) | 0.9 (1.1) |
| Notifications | 17.1 (20.3) | 6.1 (6.5) | 32.9 (39.8) | 5.2 (5.5) |
| Profile | 2.7 (3.1) | 2.5 (2.6) | 1.2 (1.4) | 1.0 (1.2) |

Somebody in few spaces, first time: feed 13.5 and 2.3, project 3.2 and 2.5, links 4.1 and 2.3, post 2.8 and 2.0, thread
2.8 and 2.0, messages 3.2 and 2.1, chat 3.0 and 2.3, notifications 2.7 and 2.3, profile 2.9 and 1.9.
Tapped 1 s after the first page: project 3.0 and 1.7, post 2.3 and 1.4, thread 2.6 and 1.4, messages 2.6 and 1.2.
At 200 ms there and back, first time: feed 10.7 and 3.9, project 4.3 and 3.6, post 4.1 and 3.4, messages 5.3 and 3.5, chat 5.4
and 4.7. Opened before, after a restart (one run): 0.7 to 1.3 s until it shows, a chat 1.3 to 1.8 s, as private answers aren't kept.

So 2 s isn't met on a first opening straight from the start: about 1 s passes before the first question, half of
it building the app on a slow phone, and a chat or the feed then asks in three or four steps. Less code at the start and
one question for each page would be next. Notifications read six things in each space; under 2 s they need a summary kept on the server.
