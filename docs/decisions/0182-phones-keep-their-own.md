# 0182. Phones keep their own things, not everyone's

Status: **accepted** (2026-12-24, owner). No DNA hash change, no reset. Builds on
[0011](./0011-phones-as-nodes.md), [0036](./0036-every-full-node-keeps-the-network.md),
[0037](./0037-sharding-policy.md) and [0187](./0187-closed-devices-dont-hold-up-a-sign-up.md).

## Context
A phone in the app was a full node: it downloaded and kept everybody's posts and projects, and told
others it could serve them, though its app is closed most of the time. The owner decided:
- a phone always keeps its owner's profile, posts, votes and projects, their private chats and
  private events in full, and a copy of what they opened;
- it doesn't promise to keep everyone else's posts and projects;
- two phones can use a private chat with no computer or server.

Holochain has one switch for this, for the whole device (`target_arc_factor` 0 or 1). Turned off
alone, it broke two things, which `tests/scenarios/tests/light_phones.rs` showed:

| Only light phones online | Before | Now |
|---|---|---|
| A seed that starts again serves everything | never (2 minutes watched) | after 20 s |
| What was written just before closing, once the app is opened again, reaches the seed | never (2 minutes watched) | after 7 s |

## Decision
- **Phones set `target_arc_factor` 0** (`native/src/network.rs`), computers stay at 1.
- **Private chats and events are kept in full by every member.** They are clones, and public networks
  never are (ADR 0065), so the conductor turns the switch back on for clones (`keep_everything` in
  `vendor/holochain_p2p`, `keep_private_networks` in `vendor/holochain`).
- **A full node serves by itself when nobody else does.** Upstream it must first compare with another
  full node. Now, after 20 s with peers online and none that keeps everything, it says that it does
  (`vendor/holochain_p2p/src/keeping.rs`). With nobody online it stays quiet, so a computer that
  starts without a network doesn't take its old copy for all there is.
- **Publishing counts only when somebody answered.** For a light phone it is the only way out. A peer
  is pinged in that network first, so closed devices don't hold up the others and a message to a
  peer that doesn't know this device yet isn't counted as sent. With nobody there, a phone tries
  again after 5 s, not 60. The first round after a start skips nothing.
- **Closing the app leaves the network** (3 s at most), so others stop asking it at once.

## Consequences
- Private chats between two phones work with nobody else online, and each phone has all of it.
- A phone needs a full node online to read what it hasn't opened before. Today that is the seed or
  any open desktop app.
- **The seed must run this version before phones do.** Merging does it in that order: the seed
  deploys in minutes, the Android build takes about an hour.
- Data a phone already stored for others stays until the app is reinstalled. It is no longer added to.
- A post written with no network at all is sent when the app is next open and online.
- A phone whose app is swiped away or that loses power can't say goodbye. It stays on the list for up
  to 20 minutes, which ADR 0187 makes harmless, and now as a device that keeps nothing.
- A node could claim to keep everything while it is still missing something written elsewhere. It
  keeps comparing with other full nodes when they appear, as before.

## Rejected
- **A share of the network for each phone.** Holochain 0.7 has only all or nothing.
- **Switching full arcs on for phones while the app is open.** Others would start relying on them.
