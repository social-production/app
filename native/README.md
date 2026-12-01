# native — desktop + mobile app (ADR 0021)

Built on Holochain's official [runtime-tauri](https://github.com/holochain/runtime-tauri)
(`tauri-plugin-hc`). The device runs its own node:

1. `src/lib.rs` registers the plugin, which boots the conductor in-process with data in the OS
   app-data dir. The keystore passphrase is random per device (`src/keystore.rs`; OS keychain in M7).
2. When the conductor is ready, the main window opens on `ui/build`, unbound. The UI asks
   `account_state` (`src/account.rs`): with no account it shows Sign up / Log in, and
   `open_account` installs the bundled hApp (`include_bytes!`) for the phrase's agent (ADR 0090).
   A log-in first sends `account_retirement` to the gateways, then restores with one holder
   enough and waits until the history arrives; it never starts a second chain (ADR 0128).
3. The plugin injects `__HC_TAURI_HOLOCHAIN__`. The UI connects with `AppWebsocket.connect()` over
   Tauri IPC and the plugin signs zome calls. No websocket or admin port is opened.

Network (ADR 0091, `src/servers.rs`): the server saved in Settings → Network, then the shipped
list (Railway, then Holochain's public dev servers); the first whose `/health` answers at start
is used. `SP_BOOTSTRAP_URL` replaces the list (an `http://` URL enables plaintext relay, for
local dev only). "Help the network" (ADR 0094, `src/helping.rs`): Settings → Network can run
Kitsune's bootstrap server (and relay) on a forwarded port; the UI announces it in the directory
(health zome `announce_server`) and every desktop saves the announced servers
(`src/announced.rs`), which the next start tries after Railway's.

Feed index (ADR 0123, `src/feed.rs`, `src/archivist.rs`): unless Storage is light
(`SP_STORAGE=light` or `storage.json`; phones default to light, `src/storage.rs`), the
app installs a second agent, the archivist, that holds the commons, and runs the gateway's
`archive` rounds over it every 15 s. `feed_index(route, query)` answers the gateway's
`/index/*` routes; the UI asks it first and falls back to the gateways while it refuses (503).
`tests/desktop/feed.mjs` checks it in the real app.

Index relay (ADR 0124, `src/relay.rs`, `src/ask.rs`): a desktop running the index enables the
directory's `index_relay` zome on its archivist, announces it daily (`health/announce_index`)
and answers asks from other people's devices from its index (60 a minute per asker). On a light
device with an account, `feed_index` instead asks up to three announced desktops through the
person's own directory cell, and refuses with 503 after 4 s so the UI asks the gateways.
`tests/scenarios/tests/index_relay.rs` proves the round trip.

Build order: `npm run build -w ui`, then `bash scripts/build-happ.sh`, then `cargo run -p native`.
Mobile (M7): the same crate builds as a library for Android and iOS (`tauri android|ios init`).

Identity: the account is the 24-word recovery phrase, as on a gateway (ADR 0090): Sign up makes
new words, Log in brings an account back from the network. Pairing a second device with its own
key (ADR 0024) still works.

CI: `.github/workflows/desktop.yml` builds the app on Linux, Windows and macOS and runs
`tests/desktop/smoke.mjs` on Linux (tauri-driver + WebKitWebDriver under xvfb). Locally:
`cargo install tauri-driver --locked`, start `tauri-driver`, then
`node tests/desktop/smoke.mjs target/release/social-production`.
