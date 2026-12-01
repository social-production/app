# 0127. The desktop app gives its installed apps the bundled coordinators on every start

Status: **accepted** (2026-12-01, owner's PC session). The desktop's half of
[0063](./0063-coordinators-per-cell.md) (the gateway's); needed by
[0124](./0124-phones-ask-desktops-for-the-feed.md). A first step of SEEDLESS C (updates).

## Context
The two-desktop check of B3 on the owner's PC (1 Dec) failed before it asked anything. Desktop
A's archivist was installed on 29 Nov with the B2 build. Its app id changes only with the
integrity version (ADR 0123), and B3 changed coordinators only, so the B3 build kept the old
archivist and its directory cell had no `index_relay` zome:

    index relay stopped: index_relay/enable_relay: ... Zome 'index_relay' not found

So A never announced itself and never answered; a light desktop could never find it. The
person's own app has the same gap: it is installed once, at log-in, and a light device asks
desktops through it (`ask.rs` calls `index_relay` on the person's directory cell). Every
coordinator-only release had this problem on desktops; B3 was the first one the app depended on.

The gateway solved it in 0063 with the admin call `UpdateCoordinators`. The desktop's runtime
(`holochain-conductor-runtime`, under `tauri-plugin-hc`) runs the conductor in process and keeps
its admin requests private: it exposes install, enable, uninstall and list, not
`UpdateCoordinators`.

## Decision
- **Vendor `holochain-conductor-runtime` 0.1.0** with one public method,
  `Runtime::update_coordinators(UpdateCoordinatorsPayload)`, which sends the same admin request as
  the websocket would (`vendor/README.md`). Drop it when upstream exposes this.
- **`native/src/coordinators.rs`**: the first time a run sees an app (by app id and agent), every
  provisioned and cloned cell gets the bundled hApp's coordinators for its role (the gateway's
  `node/bundle.rs` reading). Called from `archivist::open` and, for the person's app, from
  `account_state` (start-up) and after `open_account` (a new cell can start with the
  coordinators the conductor stored for its DNA, as 0063 found). A cell that refuses is logged and
  skipped; the next start tries again. The conductor stores the new definitions with the cell.
- **Patch the vendored `holochain`** (`src/core/ribosome.rs`): `Ribosome::update_dna_def`
  replaced the definition but kept the zome → integrity dependency map built at start, so a
  coordinator zome that is **new** in the update (B3's `index_relay`) failed every call with
  "Missing dependencies for zome index_relay" until the conductor restarted (seen on the owner's
  PC; re-enabling the app does not help, the cell keeps its ribosome). The map is now rebuilt from
  the new definition. The seed node had the same gap, hidden because it restarts on every deploy.
- No marker file: updating with the same coordinators is cheap, and the wasm modules are cached
  by hash (ADR 0053), so a start with nothing new compiles nothing.

- **Asking desktops (`ask.rs`, amends 0124):** the relay grant is written once under a lock (the
  UI asks several routes at once, and the losers of the chain-head race refused), and the whole
  ask has an 8 s limit, finding desktops included (`list_index_nodes` is a network read that took
  over 30 s while a node joined, which held the UI's gateway fallback back). Both ends log who
  answered (`index relay: answering asks as …`, `<route>: 200 from desktop …`).

## Checked (owner's PC, 1 Dec, live network)
A desktop installed with a build lacking `index_relay` (same DNA hashes) logged "Zome
'index_relay' not found"; started again on this build, it logged "coordinators refreshed in 3
cells" and "index relay: answering asks as uhCAksVZe…" a second later, with no restart. A light
desktop with an account and no gateway then got the feed from it (`projects: 200 from desktop
uhCAksVZe…`): 27 items, people, 5 scopes, markers, Region and the 422. Note that Holochain's
`replace_coordinators` adds and replaces zomes but never removes one.

## Consequences
- Coordinator-only releases now reach existing desktops at their next start, without a
  reinstall or a lost data folder.
- One admin call per cell at start; a person in many spaces has many clone cells.
- Not covered: a clone cell made during a run after an update (as 0063's `grant_new_cells`). It
  gets the new coordinators at the next start.
