# 0131. Data survives updates: tolerant reads day to day, a migrated reset when integrity must change

Status: **proposed** (2026-12-02). Builds SEEDLESS C2 (owner's decision of 19 Nov: "both"); part
of the launch plan (`docs/plans/LAUNCH.md` §2). Amends [0028](./0028-happ-versions-and-network-resets.md)'s "an integrity
change is a new network" so that a new network no longer means lost data.

## Context
Every integrity change so far started three empty networks and the demo was reseeded by script
(most recently the 2 Dec wipe). A real group can't lose its projects, votes and chats each time.
Holochain gives no in-place schema migration: integrity zomes are part of the DNA hash, so new
validation or entry types mean a new network, and entries are signed by their authors, so nobody
can copy someone else's data into the new network for them.

## Decision
**1. Most changes never touch integrity.** Integrity zomes hold entry types and validation only;
everything else lives in coordinators, which update in place (seed: `release.rs`; desktop: ADR
0127). Entry types are designed to grow without a new network:
- New fields are `Option<T>` with `#[serde(default)]`; fields are never renamed or removed.
- Enums take a catch-all `#[serde(other)] Unknown` variant, so an older reader skips a newer
  variant instead of failing the whole read.
- Behaviour that may change goes in coordinators or in data (a `Charter` setting, a vote), not in
  validation.
- CI compares each DNA's hash (`hc dna hash`) with `happ/dna-hashes.txt` and fails if they
  differ, so no reset happens by accident; an intended reset updates the file
  (`scripts/check-dna-hashes.sh --write`) and so shows in the PR's diff. Built 2 Dec (a file
  rather than a PR label, so the check also runs locally).

**2. When integrity must change: one announced, migrated reset.**
- Changes are batched (the launch reset is the first: real founders, chat invitations,
  deactivation, distribution rules). The date is announced in the app a week ahead.
- The new hApp is installed **beside** the old one. The old cells stay, read-only, for 30 days,
  so people who are away can still migrate when they come back.
- **Each person's app migrates their own data**, since only they can sign it: a coordinator
  `export_own` on the old cells returns their own records by type; `import_own` on the new cells
  writes them again in dependency order (profile, spaces they created, memberships, proposals,
  votes, plans, activities, posts, comments, chat messages).
- **Hashes change**, so the app keeps an old→new map and writes a `Migrated { old, new }` link
  for each entry. Another person's record that points at an old hash (a vote on a proposal, a
  reply to a comment) is resolved through those links when its own author migrates; if the
  target hasn't migrated yet, the reference waits and is retried on the next start.
- Clones keep their membership: a project or chat clone is recreated with a new network seed
  derived from the old one, and its members join it when they migrate.
- The seed migrates its hosted accounts itself (it holds their keys); desktops migrate their
  person and archivist on first start of the new version; phones on next open.
- What can't come across is said plainly: votes still open are closed and reopened in the new
  network rather than carried mid-count; times keep their original timestamps in a `migrated_at`
  field, since a new action's own timestamp is the migration time.

**3. Proved before it's used.** A scenario installs version N, writes a project with a plan,
votes, an activity, a post with a reply and a direct message across three agents, installs N+1
with a changed integrity zome, migrates all three, and checks every item and reference in N+1.

## Consequences
- The launch reset (LAUNCH.md §3) is the first migrated one; the test network keeps wiping until
  then.
- The tolerant-read rules change integrity code (the entry types live there), so they ship with
  the launch reset; from then on most changes stay coordinator-only.
- Writing `export_own`/`import_own` for every entry type is the bulk of the work: about two
  sessions for projects and governance, one for chats and the directory, one for the scenario.
- A reset still costs each person one app start while online; someone who never opens the app
  in 30 days loses what only they had signed (their data on other people's devices is gone with
  the old network).

## Amendment (2026-12-02, while building): migrated records carry their original action
Building `export_own`/`import_own` showed two things the decision above missed.

**Time rules break on replay.** About twenty validation rules read the action's own timestamp:
the weekly vouch cap, new members' project cap, votes and challenges that must come before an
outcome, roles that close when an activity ends, the board's record gap. Replayed at migration
time, a year of vouches lands in one second and breaks the weekly cap; a vote cast before an
outcome is now written after the migrated outcome and is "late". So:
- Each migrated record carries **proof of its original**: the old signed action (same agent key,
  so validators check its signature) and the old entry. The new integrity validates a migrated
  record **as of the original action's timestamp**, and checks that the new entry is the old one
  with only hashes swapped.
- That is new integrity (a `Migrated` wrapper the validators understand), so it ships with the
  launch reset like the tolerant entry types. Every reset after that can migrate.

**Most references are action hashes.** Entries point at each other by `ActionHash` (124 uses,
against 5 `EntryHash` and 9 `AnyLinkableHash`), and DNA hashes appear where a listing names a
clone. All three change in a new network. The migration therefore:
- swaps hashes generically: any 39-byte hash inside an entry's MessagePack, a link's base, target
  or tag that is in the old→new map is replaced (agent keys stay; they don't change);
- finds another person's new hash through a `Migrated` link from the old hash to the new one,
  **trusted only when its author is the old record's author**, so nobody can redirect someone
  else's record. Until the launch integrity adds a proper link type, the health zome's generic
  link carries it (its links already need no validation beyond the author);
- leaves a record for later if it still points at a hash nobody has migrated, and retries it on
  the next start;
- recreates each project and chat clone with the **same** network seed (not one derived from
  it): the DNA hash changes with the integrity anyway, and entries that name a space by its seed
  (listings, links, reports) then need no swap.

**Built before the reset (2 Dec):**
- `crates/sp_migrate`: the in-place hash swap and which references wait (unit-tested).
- `zomes/migrate/coordinator`, in all three DNAs: `export_own` (pages of your own chain, with
  the integrity zome names so indexes can differ), `import_own` (writes them again oldest
  first, swaps hashes, links each old hash to its new one with proof, reports what waits) and
  `resolve`. A coordinator, so no DNA hash changed (the CI guard confirms).
- `tests/scenarios/tests/migrate.rs`: two people on an old and a new network; Bob's comment on
  Ann's bug waits until Ann moves, then follows her proof link; both see the bug, the comment and
  Ann's heartbeat on the new network.

- `archive::migrate_cell` (shared by the seed and the desktop): moves one cell, keeping no state
  between runs. It exports the old chain, asks `resolve` which records already moved, and
  imports the rest in chunks. A refused chunk is retried one record at a time and the refusals
  are counted. Scenario `migrate_driver.rs`: a second run finishes what waited, and nothing
  moves twice.

**Still to build (done 2026-12-10, below):** wiring the driver in. Today a version change deletes the old apps (seed:
`release.rs::remove_stale_apps`; desktop: the person's app has one fixed id), which would throw
away the data before it moves. At the launch reset the old apps stay for 30 days beside the
new, and every start runs `migrate_cell` for each pair of cells (the seed for each hosted
person, the desktop for its person and archivist), creating each clone again with the same seed.
Then the
launch integrity's `Migrated` wrapper so time rules judge replayed history at its original time,
and then the full scenario of section 3 (plan, votes, activity, chat) across a changed integrity
zome. Holochain 0.7 also has `CloseChain`/`OpenChain` actions with a migration target, which the
driver should write so the old chain says where it went.

## Built for the launch reset (2026-12-10): migrated records keep their time
- `migrate_proof` (`zomes/migrate/proof`, shared by every integrity zome): `MigratedFrom` holds
  the old signed action and the old entry bytes. The health zome stores it as its second entry
  type and accepts it only from the old record's own author, correctly signed, with the entry
  matching its hash.
- `import_own` writes a `MigratedFrom` right before each record it moves, so the proof is the
  record's previous action. A record that came from an even older network carries its first
  proof on (the driver never splits a proof from the record after it).
- `migrate_proof::time` gives a validator the time to judge a record at: the original's, when the
  previous action is a sound proof by the same author, of the same kind of action, whose entry or
  tag is this record's with only action, DNA or entry hashes swapped (`sp_migrate::same_but_hashes`;
  agent keys must match). Otherwise the record's own time: a proof that doesn't fit is ignored,
  never a reason to refuse.
- Every time rule uses it: vouches and their cap, standing grants and steady activity, founding
  seats, new members' project cap, hourly active links (on their original day's path), and in
  projects memberships, roles open until an activity ends, hand-outs, ratings, check-ins, funds,
  assets, hand-overs, values, plans, proposals, votes before outcomes and challenges.
  Agent-activity windows read migrated actions at their original times too
  (`migrate_proof::activity_times`).
- Cost: a migrated record is stored with its proof (about twice its size), and a time rule
  fetches the previous action once.
- Known edge: a window that starts between a proof and its record counts that record at its new
  time; at worst one action written in the same instant as a migration waits an hour.
- Scenario `migrate_time.rs`: Bob takes a role before an activity ends; both move after it ended;
  the role moves (it would be refused at its new time).


## Wired in (2026-12-10): seed and desktop move accounts on start
- **Seed** (`services/gateway/src/node/migrating.rs`): after warm-up, every hosted person's app of
  another hApp version that is still enabled gets an app on this version for the same agent,
  the same clones (same network seed and properties), and `migrate_cell` for every cell pair;
  two passes, so a record waiting on someone later in the first pass moves in the second. An
  old app with nothing waiting is disabled (it stops running, its data stays).
  `release.rs::remove_stale_apps` removes a person's old app only 30 days after their new one
  was installed.
- **Desktop** (`native/src/migrating.rs`): the person's app id now names its integrity version
  (`social-production-<v>`, like the archivist's). On the first start of a new version the
  account is installed again for the same agent (no restore: a new network has no history
  yet), and every start moves what is still on older versions in the background, disables
  what is done and removes old apps after 30 days.
- **The launch itself starts clean**: the seed's `wipe::GENERATION` is bumped to `launch`, and
  the desktop removes the pre-launch unversioned `social-production` app. So test data does not
  move to the launch network; every later update moves data.
- Not yet tested end to end on a running seed or desktop: `migrate_driver.rs` covers
  `migrate_cell`; the install, clone and disable steps around it are new.
