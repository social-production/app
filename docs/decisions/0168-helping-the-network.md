# 0168. Helping the network: start with the computer, a tray icon and a reach test

Status: **accepted** (2026-12-23; the owner approved the drawing `docs/mockups/helping-the-network.html`). Builds on ADR 0091, 0094, 0132 and 0150.

## Context
The Network page's Help tab was a list of settings with words like "bootstrap server". A person couldn't tell what helping meant, whether it was on, or whether others could reach their computer (ADR 0094: the app can't tell from inside). The app also only helped while someone remembered to open it.

## Decision
- **Help tab:** four cards, easiest first (leave the app open, keep more, be a meeting point, wake people's phones), each with its state. A bootstrap server is called a **meeting point**. The server in use and "use a different one first" are folded under Advanced.
- **Start when I turn on this computer** (Network › This device): off until switched on. The computer's own list of programs holds it (`tauri-plugin-autostart`), and it starts the app with `--hidden`.
- **Hidden start** (`native/src/background.rs`): no window, and an icon near the clock with Open and Stop. Closing the window goes back to the icon. Started by hand, the app has no icon and closing the window quits, as before. If the icon can't be made (Linux without the indicator library), the window opens instead, so the app is never running with no way to reach it.
- **One running copy** (`tauri-plugin-single-instance`): opening the app while it is hidden shows its window, instead of a second process opening the same data. Off when `SP_BOOTSTRAP_URL` is set, because tests run several.
- **A restart with the window open opens it again:** Tauri restarts with the same arguments, `--hidden` included, so the app leaves a marker file first.
- **Reach test** (`native/src/reach.rs`, gateway `POST /reach`): the desktop opens the port and answers with a random word; the gateway asks the public address and says only whether the word came back. The meeting point can turn on after a "yes". If no gateway answers it can turn on untested, because a network without its seed is when meeting points matter most.
- **The key box for waking phones** shows only once members approved this computer (`push_relay_state` now returns its standing).

## Consequences
- `/reach` makes the seed call an address a stranger names. It tries only public addresses (looked up once and pinned), sends one GET of `/`, follows no redirect, answers the same "no" for every failure, and allows 50 tests a day per address.
- The test covers TCP on IPv4 or IPv6 from the seed's network. It doesn't prove that iroh peers can use the relay (still open in ADR 0094).
- The first yes is a moment in time: a home address that changes later isn't noticed.
- Some Linux desktops (GNOME without an extension) show no such icons. Opening the app again then brings its window up.
- Linux builds need `libayatana-appindicator3-dev` (`desktop.yml`), or bundling fails.
- Desktop and gateway only. No DNA changes.
