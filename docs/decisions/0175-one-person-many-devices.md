# 0175. One person, several devices at once

Status: accepted (2026-12-23, owner approved the screens, needing the 24 words to remove a device,
and any signed-in device adding another). It changes all three DNAs, so it needs a network reset.
The owner wants it before launch, so it can be tested: a reset of the test network, ahead of the
launch reset. The go/no-go test in the plan comes first.
Replaces ADR 0024's folding of devices, and most of ADR 0128's "Use it here instead", once built.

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

**Private things follow you.** A small encrypted network per person (a clone of the conversation
DNA, a new kind) holds the list of devices, projects and chats, read marks, chat settings and
blocks. Its seed and key come from the words, so a log-in with only the words finds it.

**Chats.** An invitation admits a person; each device joins with that admission plus its pass.
Inbox messages are sealed to each of the person's current devices.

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
- About 100 bytes more per device chain, one hash more per record, and one more cell per person.
  The cost on the seed is unmeasured: see the go/no-go test in the plan.
- Nothing moves over: the launch network starts empty (LAUNCH.md section 3).

## Rejected
- **One key on every device.** This is what forks today.
- **The app using the account hosted on a seed.** Smaller, but relies on a server; the owner
  chose against it.
- **Moving the chain between devices.** Only one device works at a time, and one offline device
  is enough to fork.
