# 0088. Deactivating an account is a record in the directory, honoured by every reader

Status: **accepted**, directory part built 2026-11-12 with ADR 0095 (owner, 2026-11-10: "with deactivation, I guess the directory? Remember
this app needs to function without a seed node"). Not built yet: it is a directory integrity
change, so it should ride with the next directory reset. Follows [0074](./0074-bot-reviews.md)
(paused accounts replayed by readers) and [`docs/plans/SEEDLESS.md`](../plans/SEEDLESS.md).

## Context
web's Settings → Account has **Deactivate account**: "You will be signed out and cannot sign in
again. Posts, threads, and vouches stay under this username." (password-confirmed). web-backend
marks the user inactive and refuses their sign-ins. The app has no password and no server that
can refuse a sign-in: a person's key works on any node, and the seed node will go away
(SEEDLESS.md). So the rule has to live in the data every node already holds.

## Decision
- **Record:** a `Deactivated` link from the account to itself in the directory, written by the
  account (self only, never deleted), like ADR 0074's `ReReviews`. Linking from the account
  keeps it next to the profile, standing and bot-review links that readers already fetch.
- **Readers honour it** (as they honour Paused, ADR 0074): the profile shows the account as
  deactivated; its future votes and vouches count for nothing, and it leaves quorum
  populations; its earlier posts, threads, vouches and votes stay as they were, as on web.
- **Signing in is refused by every client**, not by a server: after unlocking a key, the UI
  reads the directory and, if the account is deactivated, shows web's message and signs out.
  Gateways refuse it too, for browsers. A modified client could still write, but every honest
  reader ignores what that account does after the link, which is web's effect.
- **Directory writes after it are invalid:** ~~the identity integrity rules reject a directory
  create by an author whose chain already has the `Deactivated` link (read with
  `must_get_agent_activity`)~~. Built instead (2026-11-12): the coordinator writes the link and
  then **closes the chain** (`close_chain(None)`). Holochain's system validation refuses any
  action after a `CloseChain`, in every validator, at no cost per write (scanning the whole
  chain on every create would grow with the chain). Integrity accepts a `CloseChain` only right
  after the author's own `Deactivated` link, so a chain never closes without the record readers
  look for.
- **Built (2026-12-08): the readers**, all coordinator code, so no reset. Project DNAs do read
  the directory: each node asks its own directory cell (`full_standing_before`,
  `active_among`, `weekly_active`), as it already did for paused accounts.
  - `votes_at` is false from the deactivation on, so a later vote counts for nothing in the
    directory and in every project recount; the standing view carries `deactivated`, and
    profiles and people chips say "Deactivated".
  - Project tallies also drop a vote or rating *cast* after the deactivation, even on a
    proposal made before it (`Standing::before_leaving`, from `deactivated_since`).
  - The rolling active count and `active_among` leave the account out from then on, so it
    leaves quorum populations at once, not a week later.
  - The moderator board replays a withdrawal at the deactivation, so a deactivated moderator
    leaves the board.
  - Conversation DNAs have no votes, so nothing there changes.
- **Built (2026-11-13): signing in is refused by the closed chain itself.** Every sign-in (a
  browser through a gateway, or the desktop) grants the device a capability, a `CapGrant`
  written to the directory chain; after `CloseChain` that write fails for everyone, so no
  client or gateway needs its own check. The UI shows web's message for that error and also
  signs out a session already open when the account was deactivated elsewhere.
- **Confirm step:** web asks for the password; the app asks the person to type their username
  (it has no password) before writing the link.

## Consequences
- Directory integrity change: merging resets the directory network (test data only until
  cutover). Batch it with other directory changes.
- Works with no seed node: any node that holds the directory enforces and displays it.
- Irreversible, as on web: a person who wants back in makes a new account.

## Addition (owner, 24 Dec 2026): what the person wrote goes first
Google Play doesn't count closing an account as deleting it. So **Delete account** now does three
things in order, because a closed chain can't write any more, deletes included:

1. **Empties the profile.** The network's rules want a name, so it becomes "Deleted account".
2. **Takes down the person's own posts, threads and comments**, from whichever of their devices they
   came (`identity/my_posts`, `comments_of`). It looks again until nothing new turns up.
   Projects, events and requests stay, because others take part in them.
3. **Closes the account**, as above.

- The device remembers that it is deleting, so an interrupted deletion carries on when the app is
  opened again. If that device is lost, the person starts it again on another one: every step looks up
  what is left.
- What can't be reached is counted and said. The account stays open until the person tries again or
  chooses to close it anyway.
- The person's other devices look every five minutes, and on coming back to the app, whether the
  account was closed, and then sign out.
- Copies on other people's devices can't be called back, and the screens say so.
- No integrity change. Drawings: `docs/mockups/store-ready.html`.
