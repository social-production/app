# 0175. One person, several devices at once

Status: accepted (2026-12-23, owner approved the screens, needing the 24 words to remove a device,
and any signed-in device adding another). It changes all three DNAs, so it needs a network reset.
It ships before launch with its own reset of the test network, so it can be tested. Built.
Replaces ADR 0024's pairing and ADR 0092/0128's "Use it here instead". ADR 0145's codes stay and
now add a device.

## Context
An account is one agent key made from the 24 words, with one source chain. The same key on two
conductors forks that chain and the network rejects it for good (ADR 0128). So a person can use
the full app on one device only. ADR 0024 pairs separate devices, but only the People page treats
them as one: memberships, votes, chats and rights stay with each device's key.

## Decision
**A person key and device keys.** The 24 words make the *person key*. It is the person's id
everywhere (project and chat seeds, memberships, votes, vouches, invitations). It never has a
source chain, and it isn't kept on devices. Every install, and every person's hosted copy on a
seed, has its own *device key* and its own chain, so nothing can fork by signing in twice.

**A pass joins the two.** A pass says "this device key acts for this person", signed by the
person key or by a device that already has one (a short chain of signatures, at most 8 long).
It is the membrane proof in every DNA, so each chain starts with it and genesis validation checks
it once. A chain without a sound pass can't join.

**Rules read the person.** Entries and link tags cite the pass's action hash. Validators fetch
that action, check it is on the author's own chain, and take the person from it. Nearly all
author checks already go through `migrate_proof`'s `Origin.author`, so that is where the
translation goes. A delete can't carry a citation: when another of your devices deletes, the
action just before it is a record citing the pass, as `MigratedFrom` already works.

**Counted once.** Votes, claims and memberships are keyed by person, newest (or earliest) wins as
today. Limits read from the author's chain (vouches, board links) can only bind a device in
validation, so readers also apply them across the person's devices, earliest first. A standing
grant may cite the heads of several of the person's chains.

**A letterbox for each person.** From the same words comes a second key, the *letterbox*, which
every one of the person's devices holds. The person's key signs its name, and the devices make it
known in each network (`Letterboxes` links in the health zome). What is sealed to it opens on all
their devices, later ones included, and after a log-in with only the words. Removing a device starts
a new letterbox (the next `turn`), so what is sealed from then on is closed to it.

**Private things follow you.** Read marks, chat settings, declined invitations and blocks are notes
sealed to your own letterbox (`Notes` links; `acting::keep` and `kept`), one for each thing they are
about. They replace the private entries, which never left the device that wrote them. The network sees
that you keep notes and when, as it did with private entries, but not what about.

**Chats.** An invitation is sealed to the person's letterbox and admits the person; each device joins
with that one admission plus its own pass. The inviter's device signs, and names its pass so peers
can check that it acts for the inviter.

**Adding and removing.** Any signed-in device can add one (QR code or three words, ADR 0145), or
the 24 words can. Removing a device needs the 24 words, so a thief can't push the owner out.
A removal names the last action accepted from that device in each network; readers ignore
anything later, whatever time it claims. Devices it added are removed with it, unless the person
chooses to keep them, because a thief can add one before the removal.

## Consequences
- Signing out no longer risks the account: a new device starts its own chain, so nobody has to
  recover the old one's last entry. What was never sent from a lost device is still lost.
- A removed device keeps what it already downloaded, and may still receive messages in chats it
  knew, as ADR 0045 accepts for removed members. The removal screen has to say so. Closing this
  needs chats that move to a fresh network, which is separate work.
- Validators can't know about a removal that hasn't reached them, so removal is a reader rule.
- One hash more per record. The trial found no measurable slowdown (see the plan). Sign-up time and
  load on the seed are still to be measured.
- Nothing moves over: the launch network starts empty (LAUNCH.md section 3).

## Rejected
- **A small private network for each person's settings** (the first draft here): one more cell per
  person on the seed, for what sealed notes do in the networks people are already in.
- **Sealing to each device:** a device added later couldn't open earlier invitations.
- **One key on every device.** This is what forks today.
- **The app using the account hosted on a seed.** Smaller, but relies on a server; the owner
  chose against it.
- **Moving the chain between devices.** Only one device works at a time, and one offline device
  is enough to fork.

## As built
- **Codes and passes.** A pass is public, so a server asked to let a browser in also needs the
  approving device's signature over the code that browser shows (`account::let_in`).
- **The website is one device per person,** shared by every browser signed in there. The list shows
  the browsers one by one; signing one out takes the words too.
- **Limits.** Validators bind each device to the vouch and listing limits and the stock app counts all
  of a person's devices, but a changed app could still get a limit per device. Readers don't yet
  apply them per person.
- **A later reset** carries each device's pass (`migrating.rs::same_account`). What people wrote only follows
  once the rules read the person of a moved record: `docs/plans/MANY_DEVICES.md`, "Still to do".
- **Looking up devices must not wait.** The first version asked the network for a person's devices on
  nearly every call, and with a slow server signing up in the desktop app timed out (24 Dec). Now a
  node uses what it knows, learns of new devices once per start, and waits 1.5 s at most otherwise.
