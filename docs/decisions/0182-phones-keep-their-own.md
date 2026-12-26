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
  starts without a network doesn't take its old copy for all there is. In private chats and events
  the usual way stays: all members keep everything, so they have each other to compare with.
- **In private chats and events every member is told and asked**, whatever they say they keep
  (`members` in `actor.rs`). All of them keep everything there, but a node says so only after a round of
  gossip found nothing missing, and rounds are a minute apart. Until then two phones in a new chat
  neither told nor asked each other anything.
- **Reading a private chat or event doesn't wait for someone who just left** (`to_list`). It lists a dozen
  things one after another, and each waited the whole limit, a minute, for a phone that went without a
  goodbye; then the read failed, though everything was here. Now a list that a member answered before
  waits 5 s at most, a member that was silent isn't asked for 10 s, and what the phone holds is shown.
  One nobody answered yet waits as before (`listed.rs`, remembered on the disk beside the links, or
  someone who restarts the app just as the other leaves would wait again). Without that, 6 of 75 answers in a new chat
  failed with "You're not in this chat anymore": the list of members had never arrived.
  In a chat this device was in when the app started, what it holds will do for every list
  (`was_here_before`). The one who starts a chat may have lists nobody ever answered: opening it while
  the other's phone was swiped away took 19 s and then failed, and takes 1.6 s now
  (`a_chat_opens_while_the_others_phone_is_gone`). The price: someone who joins, closes the app before
  anything arrived and opens it with nobody there is told they aren't in the chat, until it arrives.
- **Validation asks the others for what isn't here or isn't checked yet** (`must_get_valid_record`).
  Upstream a node that keeps everything looks only at its own copy.
- **A message from somebody unknown is a reason to ask who is new** (`strangers.rs`). Kitsune drops what a
  stranger says. The one who joins a chat knows the others at once, but they knew them only after next
  asking the meeting-point server: after 10, 20, 40 s and so on, up to five minutes. Now they ask when
  something was dropped: after 2 s, then 4, 8 and so on, for as long as it goes on.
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
- Two phones that never met still need the meeting-point server to find each other. It stores no messages.
- Data a phone already stored for others stays until the app is reinstalled. It is no longer added to.
- A post written with no network at all is sent when the app is next open and online.
- A phone whose app is swiped away or that loses power can't say goodbye. It stays on the list for up
  to 20 minutes, which ADR 0187 makes harmless, and now as a device that keeps nothing.
- A node could claim to keep everything while it is still missing something written elsewhere. It
  keeps comparing with other full nodes when they appear, as before.

## A first fix that made it worse
The nightly tests caught a phone that couldn't answer in a new chat (`DepMissingFromDht`: the invitation).
The first fix stopped the 20 s rule in private chats, and asked the network through
`retrieve_public_record`. Sixteen tries passed on a fast computer. On GitHub's, some held to 2 or 1 of
their 4 cores, `two_phones_chat_with_nobody_else` said otherwise:

| | Failed | First message after |
|---|---|---|
| Before that fix | 1 of 57 | 4-17 s |
| With that fix | 7 of 52 | 5-23 s in 28, 64-70 s in 22, never in 2 |

Without the 20 s rule the phones waited for the second round of gossip. And `retrieve_public_record` is
content with a copy that arrived but isn't checked yet, so it asked nobody.

## Rejected
- **A share of the network for each phone.** Holochain 0.7 has only all or nothing.
- **Switching full arcs on for phones while the app is open.** Others would start relying on them.
