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
