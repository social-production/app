# Code map

Where to go to change something. For *why* things are built this way, read
[ARCHITECTURE.md](ARCHITECTURE.md) and the [decision records](decisions/README.md). For every
screen, dock, sheet and button by name, see [UX_MAP.md](UX_MAP.md); with pictures, [map/index.html](map/index.html). The rules every change
follows (layers, file sizes) are in [CODE_RULES.md](CODE_RULES.md).

## The shape of it

```
Rust (the network's rules)                       TypeScript (the app)
──────────────────────────                       ────────────────────
crates/sp_*        pure rules, unit-tested       ui/src/routes        one file per URL, thin
   ▲ used by                                        ▼ renders
dnas/<dna>/zomes/integrity    what's valid       ui/src/lib/features  screens and their state
dnas/<dna>/zomes/coordinator  reads and writes      ▼ calls
zomes/{health,migrate}        shared by all DNAs ui/src/lib/services  one module per thing you can do
   ▲ hosted by                                      ▼ calls
services/gateway   the seed node (browser        ui/src/lib/holo      the only code that talks to
                   accounts, feed index)                              Holochain (@holochain/client)
services/archive   the feed index, shared        ui/src/lib/domain    pure helpers: labels, dates,
                   by seed and desktop                                maths. No network, no Svelte.
native/            desktop and phone app shell   ui/src/lib/components  reusable pieces (cards,
                                                                      sheets, docks, styles)
```

Arrows only point one way: a route may use a feature, a feature may use services, services use
`holo`. `domain` and `components` can be used from anywhere above `holo`.
`bash scripts/check-boundaries.sh` enforces this.

## The three networks (DNAs)

| DNA | Holds | Zomes |
|---|---|---|
| `directory` | people, profiles, follows, holding bodies, notices, feed relay | `identity`, `holding`, `notices`, `index_relay` |
| `project` | every project, event, meetup, request, channel, community, thread and post ("spaces"), with their votes, plans, activities, the commons and chat-free discussion | `project`, `governance`, `activities`, `assets`, `discussion`, `space_scope` |
| `conversation` | direct, group and project chats, calls | `messages` |

A change to an **integrity** zome or to `sp_core` changes the DNA hash, which means a new network
(see CLAUDE.md). Most changes belong in a coordinator zome.

## "I want to change…"

| …this | Go to |
|---|---|
| A language, or right-to-left layout | ADR 0166: `ui/src/lib/i18n/languages.ts`, the script in `ui/src/app.html`, `ui/words.js`, `ui/right-to-left.js`. |
| A word or sentence on screen | Find it in `docs/STRINGS.md`, which names the file. Change it inside `t('…')`, `plural()` or `msg()`, add the Russian in `ui/src/lib/i18n/ru/` (newest part file), then run `node scripts/strings.mjs` (CI checks the list; ADR 0164). |
| How a feed card looks | `ui/src/lib/components/cards/` (`ProjectCard`, `EventCard`, `HelpRequestCard`, `ThreadCard`, `PersonalPostCard`, …) |
| What the home feed shows | `features/projects/feed/` (`homeFeedState`, `FeedFilterBar`); the index it reads is `services/archive` |
| A project or event page | `features/projects/detail/ProjectDetail.svelte` and its tabs in the same folder |
| Where a link into a project lands (`?tab=`, `?comment=`, votes, link requests) | `features/projects/detail/detailLinks.ts` |
| The bottom dock on a project | `features/projects/detail/ProjectDock.svelte` |
| Proposal / Plan / Activity phase panels | `features/projects/phases/` |
| Creating a project or event | `features/projects/create/` |
| Requests to a service | `features/projects/requests/` |
| The Commons (shared tools, holding bodies, funds) | page: `features/assets/`; project tab: `features/projects/assets/`; tables and sheets: `components/assets/`; rules: `dnas/project/zomes/coordinator/assets`, `crates/sp_asset` |
| Voting maths (66%, quorum, who counts) | `crates/sp_governance`, then `dnas/project/zomes/coordinator/governance` |
| Vote sheets | `components/governance/` |
| Chats and calls | `features/messages/`, `components/chat/`, `features/calls/`; network side `dnas/conversation` |
| A call to a closed app | sending: `services/callNotices.ts`; who may ring: `services/callers.ts`; Android: `push/Calls.kt`, `push/CallNotification.kt`; browsers: `ui/static/sw-calls.js` (ADR 0181) |
| A private message to a closed app | sending: `services/chatNotices.ts`; what a device knows of its chats: `services/chatList.ts`; the rules: `domain/chatNotices.ts`, Android `push/Chats.kt`, browsers `ui/static/sw-chats.js`; test: `tests/e2e/message-notices.mjs` (ADR 0199) |
| The map | `features/map/`, `ui/src/lib/maps/`, pins in `domain/mapMarkers.ts` |
| Notifications | text: `domain/*Notifications.ts`; page: `features/notifications/`; push: `services/push` |
| Sign-up, log-in, linking a device | `features/account/`, `features/settings/link/`, `holo/account.ts`; seed side `services/gateway/src` |
| Settings | `features/settings/` |
| Left rail, top bar, bottom bar | `components/shell/`, `features/shell/AppShell.svelte` |
| Right rail (your activity) | `features/shell/RightRailPanel.svelte`, `domain/*Rail.ts` |
| Colours, spacing, dark mode | `components/styles/` (`ux/*.css` are ours; the rest are ported from the old site by `scripts/port-styles.py`, never edit those by hand) |
| A size limit (title length, photo size) | `crates/sp_core/src/limits.rs` (changes every DNA hash) |
| The seed node | `services/gateway/src` (`node/` runs the conductor and hosted accounts, `routes/` the HTTP API, `auth/` passkeys, proof-of-work and link codes) |
| How the app starts, and what a slow start waited for | `native/src/{lib,steps,compiling}.rs`; the page's part: `holo/{connection,keptAnswers,trace}.ts`; test: `tests/desktop/restart.mjs` (ADR 0207) |
| What a glance answers without a read, and which spaces the bell leaves alone | `project/src/{glance,unused}.rs`, `discussion/src/unused.rs`, `acting/src/used.rs`; `ui/src/lib/holo/quiet.ts`, `services/newestFirst.ts`; tests: scenario `many_spaces`, `tests/ui/quiet.test.mjs` (ADR 0210) |
| The zomes that come compiled with the app | which: `native/ready/make/src/main.rs` (`FIRST_FEED`); made by `scripts/build-ready.sh`; format `native/ready`; used by `native/src/ready_zomes.rs`; test: `tests/desktop/first-feed.mjs` (ADR 0208) |
| Desktop / phone app | `native/src` (Tauri); builds in `.github/workflows/{desktop,phones}.yml` |
| A call's sound | `services/callMedia.ts`; finding a way: `features/calls/callPath.ts`, `domain/callPorts.ts`; on the phone's own hotspot: `native/hotspot`; why there was none: `services/callPathRecord.ts`; tried on simulated networks: `tests/net/calls.mjs` (ADR 0200); passed on by the seed: `services/call_relay` (ADR 0201) |
| Calls in the Linux app (ADR 0212) | the page's side: `lib/holo/callEngine.ts`; the app's: `native/src/call_engine.rs`; the engine: `services/call_engine` (built only on GitHub, by `linux-calls.yml` and `desktop.yml`) |
| Relays that pass calls on (ADR 0201, 0209) | the relay: `services/call_relay`; on a desktop: `native/src/{call_relaying,call_relay_host}.rs`; the seed's: `services/gateway/src/{routes/call_relay,node/relaying}.rs`; notes: `zomes/health/coordinator/src/announce.rs`, read by `domain/relayNotes.ts`; which one a call uses: `features/calls/callRelays.ts`, `services/callRelay.ts`; screens: `features/network/{HelpTab,PassCallsSheet,WakePhonesSheet,PushRelays}.svelte`; tried for real: `tests/desktop/passes-calls.mjs` |
| Helping while charging (Android, ADR 0183) | rules `crates/sp_charging`; `native/src/{charging,engine}.rs`; Android's side `native/gen/android/app/src/main/java/.../help`, called through `native/door`; page `ui/src/lib/features/network/PhoneStorage.svelte`; tests `tests/phone/helping.py`, `tests/e2e/charging.mjs`, scenario `helping_phone` |
| Moving data to a new network after a rules change | `zomes/migrate`, `services/archive/src/{migrate,carry}.rs` (ADR 0131, 0146) |

## How a tap becomes a record (example: Support on a project)

1. `components/cards/VoteStrip.svelte` calls its `onSignal` prop.
2. The feed state (`features/projects/feed/feedState.svelte.ts`, `signal()`) calls `setSignal` in
   `services/projects.ts`.
3. The service finds the space's cell and calls zome `project`, function `set_signal`, through
   `holo/` (`callCell`).
4. The coordinator zome (`dnas/project/zomes/coordinator/project`) writes the signal; the
   integrity zome checks it's valid; other nodes receive it and the archivist updates the feed
   index.
5. The card re-reads its counts on the next feed refresh.

## Tests

| What | Where | Run |
|---|---|---|
| Pure rules | `crates/sp_*` | `cargo test -p sp_governance` (etc.) |
| Several people on a real network | `tests/scenarios/tests/*.rs` | `bash scripts/cloud-scenarios.sh` |
| The app in a browser | `tests/e2e/*.mjs` | `bash scripts/e2e-local.sh tests/e2e/<file>.mjs` |
| Types, lint, layers, sizes | | `npm run check -w ui`, `npm run lint -w ui`, `bash scripts/check-boundaries.sh`, `bash scripts/check-sizes.sh` |
