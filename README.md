# Social Production

**Organise useful work together, for use rather than sale.**

People propose what's needed, decide together how to make it, share the work in activities and
share what's made. There is no company in the middle: no central database, no admin keys, and no
server the network depends on. It runs on [Holochain](https://www.holochain.org/), starting from
one cloud seed node and growing into a network of desktops, Raspberry Pis and phones.

Try the test network: **https://ui-production-333c.up.railway.app** (data there is reset before launch).

<p align="center">
  <img src="docs/screenshots/feed.png" width="200" alt="The feed: proposals, projects and services near you">
  <img src="docs/screenshots/project.png" width="200" alt="A project's Details tab">
  <img src="docs/screenshots/event.png" width="200" alt="A weekly meetup">
  <img src="docs/screenshots/about.png" width="200" alt="About: why and how">
</p>

<p align="center">
  <img src="docs/screenshots/desktop.png" width="820" alt="The desktop layout: channels on the left, the feed in the middle">
</p>

## What you can do

- **Propose and decide.** Anything starts as a proposal. Members vote it through its phases
  (proposal → plan → activity), with plans, values and links to other projects decided by vote.
- **Do the work together.** Projects, services, events and weekly meetups plan activities on a
  calendar; people take roles, and anyone can send a service a request.
- **Share what's made.** Batches of produce are confirmed by vote, then handed out by lottery,
  first come, equal shares, open commons or delivery to another project.
- **Hold things in common.** Holding bodies keep shared assets (tools, gear, funds) and lend them
  out, with loans, returns and donations on the record.
- **Talk.** Project chats, direct and group messages with photos, files and voice calls,
  comments and threads, notifications and push.
- **Govern the commons.** Channels and communities (public or private), moderation by elected
  moderators, bot reviews decided by members, and the network's own software changed by vote.
- **Find things nearby.** A map of projects, events and requests, with your region and distance.

## How it works

- **Your device is your account.** Your key comes from your 24-word recovery phrase; nothing
  can post as you without it. Browsers sign in through a gateway that hosts their key; the
  desktop and phone apps keep it on the device. Devices link by QR code or three words.
- **Three networks (DNAs).** `directory` (people, channels, the commons), `project` (one
  per project, event or service) and `conversation` (one per chat). Every node checks every
  record against the same rules, so a vote that breaks them is refused everywhere.
- **No seed needed in the end.** Always-on desktops keep the public data and the feed index,
  and carry everyone's public records across a rule update
  ([ADR 0131](docs/decisions/0131-data-survives-updates.md)).
  The plan for running without the seed: [docs/plans/SEEDLESS.md](docs/plans/SEEDLESS.md).

More: [architecture](docs/ARCHITECTURE.md) · [governance](docs/GOVERNANCE.md) ·
[identity](docs/IDENTITY.md) · [network](docs/NETWORK.md) · [every decision](docs/decisions/) ·
[every screen](docs/UX_MAP.md).

## Get the app

- **Browser:** the test network above; install it to your home screen from the browser menu.
- **Desktop (Windows, macOS, Linux):** downloads on the About page. An always-on desktop helps
  run the network ([docs/RUN-A-BOOTSTRAP.md](docs/RUN-A-BOOTSTRAP.md)).
- **Android and iPhone:** built every night; in the stores once signing accounts exist.

## Status

In testing before launch. What's live and what's in flight: [STATUS.md](STATUS.md). What changed
and when: [docs/CHANGELOG.md](docs/CHANGELOG.md). The launch checklist:
[docs/plans/LAUNCH.md](docs/plans/LAUNCH.md).

## Repository layout

| Path | What |
|---|---|
| `crates/sp_*` | Pure Rust rules (governance maths, limits, index); no Holochain, unit-tested |
| `dnas/`, `zomes/` | The three DNAs and their zomes (integrity rules + coordinator calls) |
| `happ/` | The hApp bundle |
| `services/gateway` | The seed node: conductor, account API and WebSocket proxy |
| `services/archive` | The feed index and archivist, shared by the seed and desktops |
| `services/geo` | Place search (Nominatim) |
| `ui/` | The SvelteKit app (browser, desktop and phones) |
| `native/` | Tauri 2 desktop and phone apps |
| `deploy/` | Dockerfiles and Railway configs |
| `tests/scenarios`, `tests/e2e` | Multi-node network tests and browser tests |
| `docs/` | Architecture, decisions (ADRs), plans |

## Getting started

```sh
# once: install Nix (https://install.determinate.systems), then trust Holochain's
# binary cache — without this, Nix compiles Holochain from source (~1 h):
printf 'extra-trusted-substituters = https://holochain-ci.cachix.org\nextra-trusted-public-keys = holochain-ci.cachix.org-1:5IUSkZc0aoRS53rfkvH9Kid40NpyjwCMCzwRTXy+QN8=\n' \
  | sudo tee -a /etc/nix/nix.custom.conf && sudo systemctl restart nix-daemon

nix develop --accept-flake-config   # holochain, hc, rust+wasm, node
npm install
bash scripts/build-happ.sh  # zomes → DNAs → hApp
cargo test --workspace      # pure rules + scenario tests
bash scripts/dev-seed.sh    # local seed node on :8080 (another terminal)
npm run dev:ui              # VITE_SP_GATEWAYS=http://localhost:8080
bash scripts/e2e-local.sh tests/e2e/accounts.mjs tests/e2e/projects.mjs   # browser tests (seed node from dev-seed with RP_ORIGIN=http://localhost:4174)
```

Rules for contributions (file and function sizes, layers) are in
[docs/CODE_RULES.md](docs/CODE_RULES.md); CI checks them.

## Roadmap

Every milestone ends deployed to `social-production-p2p`, verified by the automated tests in
`tests/` (multi-node scenarios and browser tests).

| | Milestone | Scope | State |
|---|---|---|---|
| **M0** | Foundation | repo, docs, CI, `health` zome in 3 DNAs, gateway, UI shell, desktop app, Railway seed + bootstrap, platform check | ✅ done |
| **M1** | Identity | recovery-phrase accounts, optional passkeys, hosted agents, profiles, device pairing, vouches + standing, founders | ✅ live (M1.1 fixes deployed) |
| **M2** | Projects | `web/`'s design system + shell; project clones, membership, signals, archivist, feed/search (`sp_index`), project screens ([plan](docs/plans/M2-projects.md)) | ✅ live |
| **M3** | Governance | ✅ M3a: Proposal/Vote/Outcome for edits, updates, phases ([plan](docs/plans/M3-governance.md)). ✅ M3b: plans. ✅ M3c: returns, challenge rules, reasons. ✅ M3d: project values. ✅ M3e: links between projects | ✅ live |
| M4 | Talk | ✅ M4a: project chat with replies and author deletes, polled live ([plan](docs/plans/M4-talk.md)). ✅ M4c: web's Messages page (direct and group chats, Public tab, group options, chat menu, edits, pins, read receipts, photos and files, voice calls in direct chats with web's call lines, the send icon's unread count). ✅ M4d first part: web's Notifications page and bell (phase votes, phase changes, chat replies). ✅ @mentions in every chat, with mention notifications and links to the message. Next: more of web's notification kinds as their features land (discussion threads parked: not on web's project pages) | ✅ live |
| M5 | Work | ✅ M5a: follows, Feedback page, Home scope ([plan](docs/plans/M5-work.md)). ✅ M5b first part: activities, roles, Past activity, activity notifications, project-chat photos. ✅ The right rail (with link and plan votes). ✅ M5c: public and private events, help requests (feed activity cards wait on Region, M6). ✅ M5d: channels and communities, private communities with invites, settings and votes (ADR 0068). Every browser test runs live with test founders. Next: parity pass | ✅ live |
| M6 | Platform | ✅ posts and threads, ✅ reports and moderation (ADR 0071, 0075), ✅ bot reviews (ADR 0074), ✅ service requests parts (a) and (b) (ADR 0076, 0077); ✅ map/places (ADR 0078–0085, [plan](docs/plans/M6-places.md)); ✅ software projects: pull requests, merges, merge capability, repository (ADR 0086, 0087, [plan](docs/plans/SOFTWARE.md)); service requests (c), push relay (asset management and board receipts come after parity) | ✅ live |
| M7 | Mobile + cutover | Running without the seed node ([plan](docs/plans/SEEDLESS.md)): desktop app in CI, phrase sign-in on desktop, bootstrap/relay list, Tauri Android/iOS light nodes, multi-seed failover, archivist + feed index on every full node (ADR 0036), Storage setting (light / slice / archive, size limit) and Android help-while-charging (ADR 0037), replace the FastAPI site | in progress: Android and iPhone builds nightly, desktop archivists live |
| **Launch** | Launch network | A fresh network with founding seats, blocking, distribution and data that survives updates ([plan](docs/plans/LAUNCH.md)); waits on the phone apps | next |

## License

AGPL-3.0-or-later. Holochain itself is CAL-1.0.
