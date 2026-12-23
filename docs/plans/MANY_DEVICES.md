# Plan: one person, several devices

Decision: ADR 0175 (accepted). Drawings, approved 2026-12-23: `docs/mockups/many-devices.html`.
Ships before launch, with its own reset of the test network, so everything can be tested (owner,
2026-12-23). **The owner said yes to the wipe in advance (23 Dec, ~8 pm Melbourne): once it is built
and tested, merge it, let the network start fresh and refill it with demo data** (`tests/e2e/demo*.mjs`).

## What the code looks like today (read 2026-12-23)
- About 40 integrity files use `migrate_proof`, and nearly all author checks read its
  `Origin.author`. Three rules read the author's whole chain with `must_get_agent_activity`:
  `identity/src/{chain,board,standing}.rs`.
- Seven places validate a delete or delete-link: discussion 2, project 1, messages 2, identity 2.
- About 120 lines in coordinators use `agent_initial_pubkey` as "me". Each needs sorting into
  *person* (rights, votes, authorship) or *device* (encryption, signals, own-chain reads).
- Chats already check a membrane proof (`messages/src/admission.rs`). The other DNAs install with
  none (`native/src/account.rs`, `services/gateway/src/node/`).

- To change: about 50 entry structs (a `pass` field each), 105 `create_link` calls (`acting::tag`),
  75 tag reads (strip the citation with `pass_proof::split_tag`), and the 25 coordinator files that
  `query` the caller's own chain (another device's writes are on another chain).

## Found while building the trial (2026-12-23)
- **A key without a pass is its own person.** Existing tests, the seed's own agent and the archivists
  keep working unchanged, so the build can go file by file.
- The device-to-person step sits in `migrate_proof::origin_by`, which nearly every rule and (through
  `migrate_origin`) nearly every read already calls.
- `zomes/pass/proof` (`pass_proof`) has the pass, its check and the citations; `zomes/pass/acting`
  has `me()`, `pass()` and `tag()` for coordinators. `health_integrity` checks the pass on joining,
  since every DNA includes it.
- Votes are final and the first one counts, so two devices voting at once keep the earlier vote.
- Passes sign raw bytes (`pass_proof::signed_bytes`), so an app can sign without a conductor.
- **Careful:** three chain limits (steady activity, vouches, the hourly activity link) skipped
  their check when a record's author wasn't the writing key, meaning "carried over" (ADR 0146). A pass
  makes those differ too, so `Origin.carried` now says it outright. Never compare an origin's
  author with `action.author()` to detect a carried record.
- The weekly active count decides who a vote counts against, so `Active` links cite the pass from
  the first version on; otherwise a person's votes close without them.

## Trial result (2026-12-23): go
`what_a_pass_costs`, one network, 25 joins and leaves a turn, debug build, 3 devices on 4 cores:

| Turn | Writing, pass / none | Until everyone has it, pass / none |
| --- | --- | --- |
| 1 (includes compiling) | 40.3 s / 41.7 s | 45.9 s / 45.8 s |
| 2 | 9.6 s / 9.4 s | 16.6 s / 16.0 s |
| 3 | 11.5 s / 13.1 s | 18.1 s / 18.3 s |

No difference beyond the noise. Not measured yet: sign-up time and seed memory with the letterbox and device links, and `acting::query` for someone with several devices.

## Where the build is
- Done: citations on every link, delete and entry (`acting::{create_link, delete_link, delete_entry,
  create_entry, update_entry}`; plain `hdk` versions must not be used for a person's records), `me()` in
  the directory, project and chat coordinators, devices listing themselves (`health` `Devices` links)
  and `acting::query` over all of a person's devices.
- Done: chats (step 5) and private things (step 6), with the letterbox in place of a personal
  network. `chat_devices` covers one invitation letting in two devices, deleting across devices, a
  group started from the phone, and read marks and settings following.
- The UI must join chats and private events with what the inbox returns (`inbox` gives each proof
  ready for this device; `joining` gives one for a chat of your own).
- Done: adding by code, removing with the words, a new letterbox after a removal
  (`device_adding`), the website's and the apps' own keys, the screens, all languages.
- Left: limits per person in readers (coordinator-only), passes through a later reset that keeps data,
  how many accounts fit in the server's memory, the apps tried on real devices, and dropping the
  unused `DeviceLink` code at the next reset.

## Before the first reset that keeps people's data
Found by the UI session on 23 Dec, rehearsing a migrated reset on a kept data folder (not checked here):
- `migrating.rs` takes a disabled app as already moved, but sleeping accounts are disabled too, so they
  are skipped. It needs its own "moved" mark, and to wake each old app.
- `sleep_idle` puts new apps to sleep while they are being moved, and their records are refused.
- A clone keeps its own network seed and properties, so if a DNA's integrity code didn't change, its
  clones have the same hash on both versions and making one fails (`DuplicateCellId`). Private chats
  didn't move. The integrity code has to change, not `network_seed` in `dna.yaml`.
- Each device's pass has to come along (`migrating.rs::same_account` installs without one).

## Steps
1. **Go/no-go test.** A pass as the membrane proof, one rule that reads the person from it, two
   devices voting. Measure: validation time for 1,000 votes, sign-up time and seed memory with the
   extra cell, against today. Stop and rethink if sign-up or a project page gets noticeably slower.
2. **The pass**: a pure crate (`sp_pass`: encode, chain length, rules) and a proof crate beside
   `migrate_proof`. Not in `sp_core`.
3. **Directory**: profile, vouches, standing, blocks, follows, board; removal records; readers'
   limits per person. `DeviceLink` goes.
4. **Project**: membership, roles, votes, funds, assets, activities, discussion.
5. **Chats**: admission by person, inbox sealed to the person's letterbox.
6. **Private things**: read marks, settings, declined invitations and blocks as sealed notes. The
   inbox already lists every private chat and event, so a new device joins from there.
7. **Gateway and apps**: hosted copies get their own device key; "Use it here instead" goes; the
   words are used once and not kept.
8. **Screens** as drawn, in every language.

## Scenarios that must pass
- Phone and desktop write at the same moment, both offline, then meet: nothing is rejected.
- The two vote differently at the same moment: one vote, the earlier (votes are final).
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
