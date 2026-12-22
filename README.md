<p align="center">
  <img src="ui/static/icon-512.v4.png" alt="Social Production logo" width="120" height="120">
</p>

<h1 align="center">Social Production</h1>

<p align="center">
  <b>Organise useful work together, for use rather than sale.</b><br>
  A peer-to-peer network for projects, events, services and mutual aid, decided by the people doing them.
</p>

<p align="center">
  <a href="https://ui-production-333c.up.railway.app">Try it</a> ·
  <a href="https://github.com/social-production/app/releases/tag/desktop-latest">Desktop app</a> ·
  <a href="https://discord.gg/VvbJ3hhEPb">Discord</a> ·
  <a href="https://www.reddit.com/r/SocialProduction/">Reddit</a>
</p>

---

People propose what's needed, decide together how to make it, share the work in activities and
share what's made. There is no company in the middle: no central database, no admin keys, and no
server the network depends on. It runs on [Holochain](https://www.holochain.org/): each person's
own device holds their account, and the network starts from one seed node and grows into a
network of desktops, small servers and phones.

The test network is live; its data is reset before launch.

## How it works

One project, start to finish: a community kitchen at Footscray Market. On a phone the row scrolls
sideways.

<table>
  <tr>
    <td align="center" width="20%"><img src="docs/screenshots/walkthrough/1-propose.png" width="170" alt="The kitchen's proposal: what it is and who has joined"></td>
    <td align="center" width="20%"><img src="docs/screenshots/walkthrough/2-decide.png" width="170" alt="Two values, each rated from 1 to 10 by every member"></td>
    <td align="center" width="20%"><img src="docs/screenshots/walkthrough/3-plan.png" width="170" alt="A production plan waiting for members to assess it"></td>
    <td align="center" width="20%"><img src="docs/screenshots/walkthrough/4-do.png" width="170" alt="Sessions on the calendar, each with roles to take"></td>
    <td align="center" width="20%"><img src="docs/screenshots/walkthrough/5-share.png" width="170" alt="A confirmed batch of meals and the list of who'd like one"></td>
  </tr>
  <tr>
    <td valign="top"><b>1. Propose</b><br>Anyone proposes what's needed. People join and support it.</td>
    <td valign="top"><b>2. Decide</b><br>Members name the values it should serve and rate how much each matters.</td>
    <td valign="top"><b>3. Plan</b><br>Plans are proposed and voted on against those values.</td>
    <td valign="top"><b>4. Do the work</b><br>Sessions go on the calendar; people take the roles they need.</td>
    <td valign="top"><b>5. Share what's made</b><br>Members confirm each batch, then share it by the plan's rule.</td>
  </tr>
</table>

## What you can do

- **Projects, services, events and meetups.** Everything starts as a proposal and moves through
  its phases by member votes. Anyone can send a service a request.
- **Share what's made.** Batches are confirmed by vote, then handed out by lottery, first come,
  equal shares, open commons or delivery to another project.
- **Hold things in common.** The Commons: holding bodies keep shared tools, gear and funds and
  lend them out, with borrowing, returns and donations on the record.
- **Talk.** Project chats, direct and group messages with photos, files and voice calls;
  posts, threads, requests and comments with photos, which their authors can edit or delete;
  notifications and push.
- **Govern the network.** Channels and communities (public or private), elected moderators,
  bot reviews decided by members, and the network's own software changed by vote.
- **Find things nearby.** A map of projects, events and requests, in your own time zone.
- **Your account, your keys.** A 24-word recovery phrase is your account. Link more devices by
  QR code or three words.

It works in any browser and installs on phones, with a desktop app for Windows, macOS and Linux
and Android and iPhone apps on the way. In ten languages: English, Russian,
Spanish, Mandarin, French, Hindi, Portuguese, Indonesian, Bengali and Arabic (all but English and
Russian translated by machine).

<p align="center">
  <img src="docs/screenshots/desktop.png" width="820" alt="The desktop layout: channels on the left, the feed in the middle">
</p>

## Under the hood

- **Your device is your account.** Your key comes from your recovery phrase; nothing can post as
  you without it. Browsers sign in through a gateway that hosts their key; the desktop and phone
  apps keep it on the device.
- **Three networks (DNAs).** `directory` (people, channels, the commons), `project` (one per
  project, event or service) and `conversation` (one per chat). Every node checks every record
  against the same rules, so a vote that breaks them is refused everywhere.
- **No seed needed in the end.** Always-on desktops keep the public data and the feed index, and
  carry everyone's public records across a rule update
  ([ADR 0131](docs/decisions/0131-data-survives-updates.md)). The plan for running without the
  seed: [docs/plans/SEEDLESS.md](docs/plans/SEEDLESS.md).

More: [architecture](docs/ARCHITECTURE.md) · [governance](docs/GOVERNANCE.md) ·
[identity](docs/IDENTITY.md) · [network](docs/NETWORK.md) · [every decision](docs/decisions/) ·
[every screen](docs/UX_MAP.md) · [where to change what](docs/CODE_MAP.md).

## Get the app

- **Browser:** [the test network](https://ui-production-333c.up.railway.app); install it to your
  home screen from the browser menu.
- **Desktop (Windows, macOS, Linux):** [downloads](https://github.com/social-production/app/releases/tag/desktop-latest).
  An always-on desktop helps run the network ([docs/RUN-A-BOOTSTRAP.md](docs/RUN-A-BOOTSTRAP.md)).
- **Android and iPhone:** built every night; in the stores before launch.

## Status

In testing before launch. What's live and what's in flight: [STATUS.md](STATUS.md). What changed
and when: [docs/CHANGELOG.md](docs/CHANGELOG.md). The launch checklist:
[docs/plans/LAUNCH.md](docs/plans/LAUNCH.md).

## Roadmap

1. **Web prototype** *(done)*. A conventional backend and app that tested the social mechanics.
2. **Peer-to-peer platform** *(now)*. The same features rebuilt on Holochain, on a test network
   with a seed node, browser access through gateways, and desktop and phone apps.
3. **Launch.** A fresh network once the phone apps are in the stores
   ([plan](docs/plans/LAUNCH.md)).
4. **Seedless network.** Desktops, small servers and phones carry the network themselves, so it
   keeps running without any one server ([plan](docs/plans/SEEDLESS.md)).
5. **Holding bodies and funding.** Legal bodies that hold the Commons, and community funding.

The milestone history is in [docs/CHANGELOG.md](docs/CHANGELOG.md).

## For developers

<details>
<summary><b>Repository layout</b></summary>

| Path | What |
|---|---|
| `crates/sp_*` | Pure Rust rules (governance maths, limits, index); no Holochain, unit-tested |
| `dnas/`, `zomes/` | The three DNAs and their zomes (integrity rules + coordinator calls) |
| `happ/` | The hApp bundle |
| `services/gateway` | The seed node: conductor, account API and WebSocket proxy |
| `services/archive` | The feed index and archivist, shared by the seed and desktops |
| `services/push` | The push relay that wakes closed apps and sleeping accounts |
| `services/geo` | Place search (Nominatim) |
| `ui/` | The SvelteKit app (browser, desktop and phones) |
| `native/` | Tauri 2 desktop and phone apps |
| `deploy/` | Dockerfiles and Railway configs |
| `tests/scenarios`, `tests/e2e` | Multi-node network tests and browser tests |
| `docs/` | Architecture, decisions (ADRs), plans |

</details>

<details>
<summary><b>Getting started</b></summary>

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
[docs/CODE_RULES.md](docs/CODE_RULES.md); CI checks them. Where each screen and rule lives is in
[docs/CODE_MAP.md](docs/CODE_MAP.md). The walkthrough pictures above come from
`tests/e2e/readme-shots.mjs` (on the launch branch until launch).

</details>

## License

AGPL-3.0-or-later. Holochain itself is CAL-1.0.
