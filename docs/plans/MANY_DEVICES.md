# Plan: one person, several devices

Decision: ADR 0175 (accepted). Drawings, approved 2026-12-23: `docs/mockups/many-devices.html`.
Ships before launch, with its own reset of the test network, so everything can be tested (owner,
2026-12-23). The reset wipes the test data: tell the owner and get a yes right before that merge.

## What the code looks like today (read 2026-12-23)
- About 40 integrity files use `migrate_proof`, and nearly all author checks read its
  `Origin.author`. Three rules read the author's whole chain with `must_get_agent_activity`:
  `identity/src/{chain,board,standing}.rs`.
- Seven places validate a delete or delete-link: discussion 2, project 1, messages 2, identity 2.
- About 120 lines in coordinators use `agent_initial_pubkey` as "me". Each needs sorting into
  *person* (rights, votes, authorship) or *device* (encryption, signals, own-chain reads).
- Chats already check a membrane proof (`messages/src/admission.rs`). The other DNAs install with
  none (`native/src/account.rs`, `services/gateway/src/node/`).

## Steps
1. **Go/no-go test.** A pass as the membrane proof, one rule that reads the person from it, two
   devices voting. Measure: validation time for 1,000 votes, sign-up time and seed memory with the
   extra cell, against today. Stop and rethink if sign-up or a project page gets noticeably slower.
2. **The pass**: a pure crate (`sp_pass`: encode, chain length, rules) and a proof crate beside
   `migrate_proof`. Not in `sp_core`.
3. **Directory**: profile, vouches, standing, blocks, follows, board; removal records; readers'
   limits per person. `DeviceLink` goes.
4. **Project**: membership, roles, votes, funds, assets, activities, discussion.
5. **Chats**: admission by person, inbox sealed per device.
6. **The personal network**: devices, projects, chats, read marks, settings, blocks. A new device
   joins everything listed there.
7. **Gateway and apps**: hosted copies get their own device key; "Use it here instead" goes; the
   words are used once and not kept.
8. **Screens** as drawn, in every language.

## Scenarios that must pass
- Phone and desktop write at the same moment, both offline, then meet: nothing is rejected.
- The two vote differently: one vote, the newest.
- A project made on the phone is managed from the desktop; a post from one is deleted from the other.
- A new device sees every project and private chat, with read marks.
- Two devices can't get twice the vouches.
- A removed device's later writes, backdated ones included, are ignored everywhere, and so are
  devices it added, unless the person kept them.
- Someone without the words can't remove a device. A forged or copied pass can't join.
- Log in with only the words when every device is gone.
- Delete account from one device covers all of them.

## Combine with
`claude/safety-ticks` (the project DNA also changes there) and LAUNCH.md section 3's list.
`claude/launch-dna` and `claude/launch-migrate` have nothing that isn't on main.

## Open
- Private chats after a phone is stolen: a removed phone may still receive new messages in chats it
  knew. Moving a chat to a fresh network would close it.
- Whether a new device downloads old photos at once or when opened (phone data and storage).
