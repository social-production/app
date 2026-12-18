# 0135. Founding seats: the first two accounts on the launch network are its founders

Status: **built on `claude/launch-dna`, not merged** (2026-12-02). It merges with the launch
reset. The owner decided on 2 Dec: "first two accounts made are founders, which will be me and my
wife before I tell others to join", and "if someone somehow gets it, before me ill just reset again".
Replaces the pinned-keys plan in `docs/plans/LAUNCH.md` §3.

## Context
Founders start Full and are the first moderators (ADR 0126), so the vouch chain can begin.
Test networks list founder keys in `dnas/directory/dna.yaml`. The owner doesn't want their own key
written into the launch code. A peer-to-peer network has no global "first": two people can't
agree on who was earlier without a clock everyone trusts.

## Decision
- One chain does give an order: the seed's own. The launch DNA's properties name the seed's
  archivist key (`founding_key`) and a count (`founding_seats: 2`), and list no founders.
- When the seed signs up a new browser account (`/account/open` with mode `signup`), its archivist
  writes a `FoundingSeat { agent }` and links it from the `founding` anchor
  (`identity.give_founding_seat`). A sign-in or restore gets no seat. Desktop sign-ups don't go
  through the seed, so they get none either; the owner and the owner's wife sign up in a browser.
- Integrity accepts a seat only if the founding key wrote it, for another agent, while its own
  chain holds fewer than `founding_seats` earlier seats (`must_get_agent_activity`). A third
  seat is invalid however it's sent. Seats can't be updated or deleted.
- A seated agent proves Full standing with `StandingProof::Seat(seat)`; validators check that the
  seat names the author and is older than the action. In the coordinator, founders are the listed
  ones plus every seat (`seats::all_founders`), for standing, the moderator board and `founders`.
- `GET /founding-key` returns the archivist key, to write into the launch DNA. It's public, like
  any agent key.

## Consequences
- Whoever signs up first through the seed after launch is a founder. If that isn't the owner,
  the owner resets again.
- The seed must keep its lair keystore (it does: `/data`, `LAIR_PASSPHRASE`); the key only
  matters until both seats are given.
- An integrity change, so it waits for the launch reset with the others in LAUNCH.md §3.
