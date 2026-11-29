# 0123. The desktop app runs the feed index itself (SEEDLESS B2)

Status: **accepted** (2026-11-29, owner's PC session). Plan:
[`docs/plans/SEEDLESS.md`](../plans/SEEDLESS.md) phase B, step B2. Builds on ADR 0031 (the
archivist and the feed index), 0037 (Storage modes), 0065 (the commons) and 0093 (geocoding on
the device).

## Context
The feed, people search, channel lists, paused accounts, map markers and Region all come from
the seed node's index (`GET /index/*`). B1 (#328) moved that index into `services/archive`,
behind a `Calls` trait the gateway implements over its embedded conductor. A desktop already
holds the whole commons (full arc, ADR 0036), so it can build the same index from its own copy
and stop needing the gateway for the feed.

## Decision
- **Which devices run it.** ADR 0037's Storage mode decides: "share a slice" and "keep
  everything" run the index, "light" does not. Today the mode is the product default (desktop:
  share a slice; phones: light), so every desktop runs it and phones are unchanged. Until
  Settings gets a Storage row (a redesign, so a mockup first; it comes with the arc policy when
  sharding starts), `storage.json` in the app's data folder (`{"mode":"light"}`) or the
  `SP_STORAGE` environment variable overrides it. The mode decides only whether the index runs:
  the arc stays as it is (full) for every mode, so nothing else changes for anyone.
- **The archivist agent.** The desktop installs a second app, `archivist-<hApp digest>`, for an
  agent key it makes once and keeps across hApp versions (the key of the previous archivist app
  is reused, and that app is removed once the new one is on), as the gateway's archivist does
  (ADR 0034). It holds the commons and the directory and never writes. No window is bound to
  it, so the UI cannot call it.
- **Zome calls** go through the plugin's in-process runtime: the call is signed with the
  archivist's key (`Runtime::sign_zome_call`) and handled as an App API `CallZome`
  (`Runtime::handle_app_request`). No websocket or port is opened. This is native's `Calls`
  (`native/src/archivist.rs`), the twin of the gateway's `AsArchivist`.
- **Rounds** are the gateway's: `archive::archive_round` every 15 s, `people_round` every
  fourth round.
- **One set of answers.** The parameters, checks and answer shapes of `/index/projects`,
  `people`, `scopes`, `paused`, `map-markers` and `region` move from the gateway's routes into
  `archive::api`. The gateway's routes become thin over it (same answers and error codes), and
  the desktop's `feed_index(route, query)` command answers the same routes with the same
  module, as `locations` does for places (ADR 0093). A refusal is `{ status, error }` with the
  gateway's code.
- **Until the index is ready** (the first round that found a space, or two minutes of rounds,
  when an empty network really is empty), the command refuses with 503 `index_not_ready`.
- **The UI** (`holo/feed.ts`) asks the device when `inNativeApp()`, and falls back to the
  gateways when the device refuses; with no gateway, the device's refusal is shown.

## Consequences
- No DNA change and no network reset. The gateway's answers are unchanged.
- A desktop shows its own feed while the seed node is down, and the seed answers fewer feed
  requests.
- Memory: the archivist is a second agent with its own cells in the directory and the commons,
  plus the index in memory. Measured on the owner's PC (see below); the seed uses about 650 MB
  for its archivist and index together with everything else it runs.
- B3 (phones ask a desktop over Holochain) builds on this archivist agent: it is the agent
  that answers.

## Measured (2026-11-29, owner's PC)
To be filled in from the measurement before merging.
