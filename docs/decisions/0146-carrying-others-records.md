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
  only what nobody carried (private notes, settings). Their key is the same, so their later
  edits of a carried record pass the "only the author" rules through `author`.
- **What is carried, by whom.** Public spaces (directory, commons, every public project and
  event) by the seed and by desktops that hold them; a private project or a private chat only
  by its own members, since nobody else holds it. The first member to update carries the whole
  conversation, everyone's messages with their signatures and dates.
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

## Building it (in order)
1. `migrate_proof::author` and carried-copy detection; unit tests.
2. Every integrity rule reads `author` (about 160 places in 5 zomes); scenarios unchanged.
3. `export_held`: a coordinator function that pages the public records a node holds for a
   space (by the links each space already has), and the private ones for a member.
4. `archive::carry_space`, run by the seed and desktops after their own migration.
5. Reads show the original author (about 40 places in coordinators).
6. Scenario: Ann founds a project, Bob comments and votes, Ann never updates; after the reset
   Bob's node carries Ann's project and Bob's own things attach to it.

This changes integrity, so it ships with the launch reset.
