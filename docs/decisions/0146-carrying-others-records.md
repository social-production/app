# 0146. Any node carries others' records across an update, as proven copies

Date: 2026-12-10. Status: accepted (owner, 2026-12-10: "that should be built now"). Amends ADR 0131.

## Context
ADR 0131 moves each person's records with their own app, because only their key can sign on
their own chain. The owner asked what happens to a project whose founder never comes back,
moved on or died: under 0131 it never reaches the new network, and everyone's replies, votes
and roles on it wait for ever. A network meant to outlast any one person can't depend on every
author returning.

The key is not the problem: it comes from the person's 24 words, so it is the same on both
networks. What is missing is someone else being allowed to bring the records across.

## Decision
**Carrying.** Any node that holds a record on the old network may write it into the new one as
a *carried copy*: the record, written by the carrier, right after a `MigratedFrom` proof whose
old action is signed by the original author (the same proof own migration uses, ADR 0131).

- **The new rules read the original author.** `migrate_proof::author` gives a validator the
  author to judge a record as: the proof's author when the record carries a sound proof of the
  same content, else the record's own. Every rule that reads `action.author()` reads this
  instead, and the time rules already read the original time. Coordinators show the original
  author the same way. So a carried vote is Ann's vote, a carried project is Ann's project.
- **Once each.** Each old record is carried once: the import asks `resolve` first, as own
  migration does, and a record already moved (by its author or another carrier) is skipped.
  Reads that count per person (votes, members) already keep one per author, so a rare race
  that carries a record twice changes no count; lists drop duplicates by original hash.
- **The author comes back.** Their own migration finds its records already moved and moves
  only what nobody carried (private entries such as their device settings). Their key is the same, so their later
  edits of a carried record pass the "only the author" rules through `author`.
- **What is carried, by whom** (owner, 2026-12-10: "always-on nodes ... would be mostly
  responsible as well as seed nodes for carrying everything over that is public"). Everything
  public (the directory with everyone's profiles, notes, vouches and feedback; the commons;
  every public project and event) is carried by the always-on nodes: the seed's archivist and
  each desktop's archivist, which already keep it all. A person's own devices carry only what
  nobody outside its members holds: their chats and their private projects and events
  (`archive::members_only`). The first member to update carries the whole conversation,
  everyone's messages with their signatures and dates.
- **Chain rules.** Rules that read the author's own chain (rate limits, standing, the board's
  record gap) read the carried copies' original times through `activity_times`, as for own
  migration; a carried record is never refused only because the carrier's chain is busy.

## A limit, found while designing this
A proof proves the author signed the old action, not that the old network accepted it. So a
person could sign a fake, back-dated record with their own key and migrate (or have it carried)
as if it were history. This was already true of ADR 0131's own migration. Its reach is small:
it can only add records in that person's own name; decisions that closed before the update
carry their recorded outcome, so a back-dated vote changes no result; an open decision is
counted again on the new network, where a vote was allowed anyway. What remains is cosmetic
(for example a back-dated role on an activity that ended). Recorded here so it is not
mistaken for a guarantee.

## As built (2026-12-10)
- **Rules:** `migrate_proof::{origin, entry_origin, app_origin, link_origin, removal_origin,
  record_origin, author_of}` give every integrity rule the original author and time; all five
  zomes read them. Rules that count the author's own chain (vouch and project caps, founding
  seats, steady activity, the hourly active link) skip a carried copy: it was held to them on
  its author's old chain, and the carrier's chain says nothing about the author's.
- **Which copy wins:** `resolve` prefers the author's own move; otherwise the earliest carried
  copy, and a carrier's old → new link only counts when the new record really sits right after
  a proof of that old action. So nobody can point someone else's old record at their own.
- **Finding records:** the migrate coordinator's `chain_of` reads anyone's chain on the old
  network (`get_agent_activity`), and `link_authors` names who linked from a hash.
  `archive::carry_cell` walks outwards from one's own chain (people named in records, people
  who linked from what records point at), up to 5 000 people a run, and writes each chain
  through `import_own`, three passes so cross-references settle. The seed's archivist
  (`Node::carry_public`) and each desktop's (`migrating::carry_public`) carry every network
  they hold on every start while their previous version's app is kept (30 days); hosted
  accounts and a person's devices carry only their members-only networks.
- **Reads:** coordinators read authors and times through `migrate_origin` (`get_links`,
  `author`, `time`, `origin`, `action`). Each check costs one more local lookup per record.
  These look the proof up with `get`, never `must_get_*`: in a zome call a failed `must_get_*`
  aborts the whole call and the guest can't catch it, so one neighbour not yet moved broke a
  whole project page (found by the local-seed update test, 11 Dec). Validation keeps
  `must_get_valid_record` (`migrate_proof::origin`); reads pass their own lookup
  (`origin_by`, `record_origin_by`, `action_origin_by`).
- **Test:** `tests/scenarios/tests/migrate_carry.rs`: Ann reports a bug and Bob comments; only
  Bob updates; his node carries Ann's bug and heartbeat, his comment attaches, and when Ann
  comes back later her run writes nothing.

Also `migrate_carry_chat.rs` (one member carries a whole private chat for one who never
returns) and `migrate_carry_archivist.rs` (an archivist, who wrote nothing, starts from
everyone in the old directory).

- **Hashes written as text** (14 Dec): a public project's directory listing names its space
  inside its network seed, as text (`<creator>.space.<charter hash>`). `sp_migrate` swaps a
  hash written as text (`u` + base64url of its 39 bytes) as well as raw ones, and waits for it
  the same way; the charter lives on the project network, so `import_own` asks the app's other
  roles (`resolve` in project and directory) for hashes this network doesn't know.
  `migrate_listing.rs` checks it.
- **Retries:** the seed runs up to four rounds 15 s apart, and a desktop three, so a record
  waiting on someone later in the same start moves in the same start. The log counts only
  what still waits after the last round, and names each network's moved, already, waiting,
  dropped and refused.
- **Checked end to end** (14 Dec): a local seed on version 1, Ann starts a public project and
  writes in its chat, Bob (not a member) replies; the seed restarts on version 2; the project
  opens from the feed at its new address and both messages show with their original times.
  `migrate_listing.rs` also has the same chat as a network test.

This changes integrity, so it ships with the launch reset.

## Update (owner, 2026-12-10): always-on nodes hold every public project, within their limit
"Always on nodes have choice to hold certain amount of data, and later when there are lots they
will naturally shard and share data."
- Public projects, events and requests are spaces in the commons (ADR 0065), one network the
  archivists already keep whole, so every public project is carried even if all its members
  vanish. Nothing has to be joined per project. Private ones are clones only their members hold,
  so only members can carry them.
- Each always-on node's "use at most N GB" limit (ADR 0037) can't shrink it to a share yet:
  Holochain 0.7 has only a full or an empty arc. Until Holochain's sharding lands, every always-on
  node keeps (and carries) a full copy; the Network page says so.
