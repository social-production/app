# 0202. Show what is known: names, open votes, chats and notifications don't wait for the slowest answer

Status: accepted (2026-12-29). No DNA hash change, no reset. Continues [0160](./0160-project-page-copies.md),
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

Signing out forgets the names, the notifications and the page copies.

## Measured
