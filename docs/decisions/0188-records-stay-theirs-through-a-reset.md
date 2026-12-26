# 0188. What people wrote stays theirs through a network reset

Date: 2026-12-24. Status: accepted (the owner agreed to the reset; all data today is test data). Builds on
ADRs 0131, 0146 and 0175. **Changes the rules of all three DNAs**, and ships in the same reset as moderator
powers (ADR 0184). That reset loses what was written before and keeps the accounts (ADR 0198). Every later one can keep it, because of this.

## Context
ADR 0131 moves records to a new network with proof of their original, and ADR 0146 lets any node carry other
people's. Then ADR 0175 gave a person several devices. A record is now signed by a *device's* key and cites a
pass that says whom the device acts for, and that pass is a record of the old network. So after a reset
nobody could tell whose anything was. Accounts came across; what people wrote would have been lost.

Going through the rules turned up more that a reset would have broken, and ways to misuse it.

## Decision

**A proof says whose device it was.** `MigratedFrom` holds the start of the old chain (its signed
`AgentValidationPkg`), which has the pass in it. The health zome checks every signature in that pass when the
proof is written, as nobody on the new network ever did. The person is taken from there. The cited pass is
swapped for this device's own when it moves its own records; in carried ones it is as it was at first.

**Checked once, then trusted.** Every zome refuses a record that isn't what the proof before it says
(`migrate_proof::refused`). Readers compare nothing and check no signature, so a moved record costs about
what any other does.

**A moved record points at the same things.** Only hashes could differ before, but nobody checked *which*:
a stranger could move Ann's vote and put it on another proposal. Now each swapped hash has to be the moved
copy of the old one (`moved_copy`). A record moved twice keeps its first proof, and a `Moves` entry names it
on each network in between. Types that name things in another network (`Elsewhere`) can't be checked.

**A chain says which chat it is in.** The start of a chain in a chat or a private project holds that
network's seed (`Joining.network`), checked on joining. A clone keeps its seed through a reset, so what Ann
said in one chat can't be moved into another as if she had said it there. The same goes for a manager's grant.

**Chats can be joined again.** An admission names records of the old chat. The old chat now makes it whole
(`messages::rejoining`): the inviter's pass itself and the signed grants back to the creator. For devices
that join later, the person's `Invite` in the new chat is enough (`Listed`). Whoever moves an invitation by a
co-manager sends that person's inbox a new note, since the one they have names the old grant.

**Removed devices.**
- A removal says how far the device counts as a *place* (when its chain began, and the number of the action)
  instead of by an action's hash, which might be one that doesn't move. After a reset, what the device wrote
  in the old network still falls before or after it. Readers no longer fetch anything for it.
- Only the person's own devices may write a removal down. Before, a stranger could copy one with an earlier
  end, and everything that device ever wrote would have disappeared.
- Whoever carries a chain leaves out what came after the removal, and readers ignore it if someone doesn't.

**Everything of a person's comes together.** A device also moves what its person's other devices wrote, as a
lost one never comes back for its own. Much of what the app shows people about themselves is read from their
own chain, but others may have carried their records first. So each device notes which of its person's records
are on other chains (`Carried`), and `acting::query` includes those. It also leaves out what this device
carried for other people, which used to count as its owner's.

**Sealed notes are written again.** Read marks, chat settings and blocks name things by hash, sealed, so only
the person's own device can move them.

**A hash is told by its checksum**, not only by its first three bytes. A photo's bytes hold those by chance
(about 1 in 40 parts of a photo), and it would then have waited for ever for a record that never was.

**Nothing waits for ever.** Links in people's texts to things that are gone don't hold a message back. After
20 of the 30 days, records are moved whatever they point at (`Unmoved`).

**Removed material stays behind.** Whoever carries a network leaves out what moderators removed as child abuse
material (`left_behind`, ADR 0184). Nothing waits for it. The record of who removed it moves, with the report
it answers, so the public list stays. So do other people's replies: a moved reply or report isn't asked again
whether what it is about exists (`Origin.moved`). Votes on the removed item stay behind with it.

**Signed in while it moves.** An open page asks for permission to write in the new networks by itself, and
`/session/resume` moves an account that isn't there yet first. An older kept network that was moved before
isn't moved again.

## Cost of reading
The same for what people have written here: every read of `moving_tests` in one go took 16.2 and 17.9 s with
the rules before this, 17.1 and 17.1 s with these (a debug build, two runs each). After a move, with every
record a moved one and the old network still running beside the new, 19.6 s. No read calls another zome more
than it did.

## What doesn't come along
- **Something a moderator removed can't be put back** after a reset, as nobody carried it.
- **Someone who doesn't open the app for 30 days** loses what only they could move: read marks, chat settings,
  blocks. Their public records are carried. A private chat is carried by the first member who comes back.
- **A private chat or event none of whose members come back** within 30 days.
- **Ringing, presence and hourly notes** about nodes, which are made anew.
- A co-manager's invitation that nobody accepted works again once a member has moved the chat.

## Limits
- **A proof shows a device signed something, not that the old network took it** (as in ADR 0146). So a person
  can invent history of their own. A thief with a removed device's key can write records that claim to be from
  before the removal, and a changed app can carry them. Readers can't tell. Closing it takes a list of where
  each chain ended, signed at the reset. That can go in the *next* reset's own rules; nothing is needed now.
- **Text and other networks aren't checked.** A listing, an asset or a proposal that names something in another
  network could be moved so that it names something else there.
- **Vouches** a stranger carries skip the weekly limit, as before.

## For whoever makes the next reset
- `check-dna-hashes.sh --write` refuses a reset that leaves one DNA's code as it was.
- **Keep** the health zome first in every `dna.yaml` with its entry types in order (a unit test checks), each
  clone's seed, and integrity zome names.
- **A new entry or link type that names another network's records goes in that zome's `ELSEWHERE`.** Without
  it those records can't be moved.
- **Nothing may point at an entry that cites a pass by its *entry* hash**, as that changes.
- `services/gateway/src/node/moving_tests` moves a neighbourhood twice. Add new kinds of records there.

- **Merging this with ADR 0184:** `Takedown` goes in the directory's `ELSEWHERE.entries`, and `Takedowns` in the
  discussion zome's `ELSEWHERE.links`. Both name records of the other network.

## Also in this reset
The unused `DeviceLink` pairing (ADR 0024) is gone.
