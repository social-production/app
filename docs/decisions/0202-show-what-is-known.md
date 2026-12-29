# 0202. Show what is known: names, open votes, chats and notifications don't wait for the slowest answer

Status: accepted (2026-12-29); what shows bit by bit is replaced by [0205](./0205-pages-open-whole.md). No DNA hash change, no reset. Continues [0160](./0160-project-page-copies.md),
[0173](./0173-fewer-round-trips.md) and [0176](./0176-no-reload-on-return.md).

## Problem
The owner, 29 Dec 2026: the app is very slow overall, "Open a vote" on links takes ages, and notifications,
posts and the message panel say "someone" and then the username. Traced on the live network and on a local
seed behind a slow line, most of the waiting had one shape: a screen that knew something showed nothing, or
something wrong, until its last and slowest answer was in.

- **Names.** `namesOf` answered for everybody or nobody, so one person who couldn't be read held back the
  rest, and "Someone" stood in meanwhile. Nothing remembered a name from one start to the next.
- **Links.** Each linked project is its own network. The tab first read this project's side, then waited for
  every linked project, then asked for the paired list. An open vote that this project's own answer already
  held waited for all of it.
- **A post** waited for its comments, their votes and their reports. **Chats** waited for the slowest of all
  chats, each time Messages was opened. **Notifications** waited for every space you're in.
- **Coming back signed in**, the server was asked to let the browser in only once the first screen was
  built, about a second after the code had arrived on a phone. Every other question waits for that one.
- **A project page** loaded the map's code (1 MB) before showing anything, for a pin sheet inside its edit form.

## Decision
- **A name book** (`services/nameBook.ts`): the names this device has read, for each account, the newest
  1,000. `namesAsTheyCome` shows the known name at once and asks behind it; `namesOf` leaves out whoever can't
  be read. While a name is on its way, `PersonName` shows a grey bar (inside a sentence "…"). "Someone" is only for a
  person who still can't be found after the last try, 37 s.
- **Links in steps** (`services/links.ts`): this side's open votes at once, with a grey bar for the other
  side's count; after 1.5 s the places that have answered; then all of them. A link this side agreed to is
  not called an open vote while the other side is unread. Settled votes are closed after the list shows.
- **Posts and threads** show once the post and its reports are read; comments follow. Their last copy opens
  first, as a project's does (ADR 0160). What was removed or covered isn't in the copy.
- **Chats** show as they answer, every 0.4 s, on the first opening; later ones start from the list as last
  read. That list is only in memory: messages are private.
- **Notifications** open on the list this device showed last; what came from a private chat isn't written
  down. On a new device the cards show as they come, about once a second.
- **Asked early**: `index.html` sends `/session/resume` itself, as it already opened the socket, and the app
  takes over the answer (`takeEarlyResume`). It needs the public half of this browser's key, kept beside `sp.account` in localStorage (`sp.resume`); the
  session itself stays in IndexedDB. Reading it there first was tried: a phone answers that only after the code has run. The connection starts with the code, not after the first screen.
- **The map's code** loads when the pin sheet or the map opens, and 12 s after the start while the browser is idle.
  `tests/ui/mapCode.test.mjs` keeps it out of every page's own code.

- **Holding bodies** for a gift or a fund come from the seed's quick copy (ADR 0157); the person's own cell
  answers for what they opened a moment ago. "Loading…" stands above a button that still waits for them.

What is said in a private space (a private community, invite only) is never written down in the browser:
no page copy, for posts and projects alike, and no notification. A kept name is shown and still asked for again once per
opening. Signing out, or deleting the account, forgets the names, the notifications, the page copies and `sp.resume`
(`tests/e2e/left-behind.mjs`).

## Measured
A local seed node (debug build, its data from `demo-data.sh`), Chromium at 390 × 844 with the CPU four times slower, 150 ms
there and back and 10/3 Mbit/s to both the site and the seed, somebody signed in who comes back; main and this
in turn, medians of five. The app's code was in the browser's cache; the project, thread and link votes hadn't been
opened on this device before (their kept copy shows them sooner). Seconds until what you came for shows, and zome calls by then.

| | before | after |
|---|---|---|
| Link votes | 11.2 s, 110 calls | 6.6 s, 31 calls |
| Notifications, seen before | 8.6 s, 103 calls | 2.1 s, none |
| Notifications, first time | 9.4 s, 105 calls | 9.1 s, 104 calls (three runs) |
| Messages | 6.0 s, 52 calls | 4.1 s, 28 calls |
| Messages, opened again | 1.4 s | 0.1 s |
| A post or thread | 4.4 s | 3.5 s |
| Its comments | 4.2 s | 3.6 s |
| A project | 5.1 s | 4.6 s |
| The app, on the feed | 2.6 s | 2.7 s |

"Send for votes" on an idle seed (three runs each, no network delay): recording a gift 1.6 s before and 0.2 s after,
starting a fund 2.0 s and 0.5 s.

What is left of a project's time is mostly the server's answer to `get_project`. A first-ever visit to a project
downloads 0.9 MB instead of 1.2 MB.
