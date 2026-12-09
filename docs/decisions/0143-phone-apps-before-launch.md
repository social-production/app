# 0143. Android and iPhone apps before launch

Status: **accepted** (owner, 9 Dec 2026). Amends `docs/plans/LAUNCH.md` §5 (phones came last,
after the group was in) and builds on ADR 0011 (phones are nodes), 0020 (mobile build findings),
0021 (Tauri with Holochain's runtime) and 0124 (phones ask desktops for the feed).

## Context
The owner wants real phone apps before launch, not only the installable browser app. `native/`
is a Tauri 2 app that already builds the desktop app; Tauri 2 builds Android and iOS from the
same crate. The embedded conductor already cross-compiles for Android in CI; iOS fails to
compile because Holochain 0.7's keystore needs `sysinfo 0.38`, which has no iOS support (ADR
0020).

## Decision (owner, 9 Dec)
- **Both platforms, before launch.**
- **The phone is a full node, like the desktop**: its own conductor and its own keys (ADR 0011).
  It syncs while open; phones stop apps in the background, so it asks desktops for the feed
  (ADR 0124). The desktop-only parts stay off phones: the self-updater (the stores update
  apps), "Help the network" (a bootstrap/relay server) and the feed index.
- **Android: both a download and Google Play.** A signed APK on the About page's Get the app
  section from the first build; Google Play once its review allows (a new personal developer
  account must first run a closed test with at least 12 testers for 14 days).
- **iPhone: the App Store from the start** (not TestFlight first). It needs the owner's Apple
  Developer Program membership ($99 USD a year). Builds run on GitHub's macOS machines; the
  owner has an iPhone and an Android phone to check on, and no Mac.
- **iOS compile fix:** a patched `sysinfo 0.38.4` in `vendor/sysinfo`, applied with `[patch]`
  the way we already vendor a patched Holochain (ADR 0053, ADR 0020 option b). `sysinfo 0.39`
  turned out to fail on iOS the same way (checked 9 Dec), so waiting for upstream wouldn't help.
  The patch defines `RTM_IFINFO2` locally on iOS (the `libc` crate leaves it out; the value is
  the same as macOS) and makes `open_files` return `None` there (libproc isn't public on iOS).
  `cargo check --target aarch64-apple-ios` of the patched crate passes on Linux.
  Two more crates needed the same kind of fix, found on GitHub's Mac: `netdev` 0.46.3 (no
  `in6_ifreq` in `libc` for iOS) and `libc` 0.2.191 itself (it drops the `net/route.h`
  constants on iOS, which iroh's `netwatch` uses). The app also links Apple's
  SystemConfiguration framework (`bundle.iOS.frameworks`). With these the iPhone app builds for
  the simulator (9 Dec). None of the patches changes a DNA hash (compared with main).
- **Builds:** `.github/workflows/phones.yml`, on main and nightly like the desktop. Android
  builds an APK and an App Bundle (signed when the owner's key is in GitHub); the APK goes to
  a rolling `android-latest` release for the About page. iOS generates the Xcode project on
  GitHub's Mac (`tauri ios init`), builds for the simulator without signing secrets, and with
  them signs and uploads to App Store Connect. `native/gen/android` is committed (with release
  signing read from `keystore.properties`); `gen/apple` is generated each build.

## Consequences
- Launch now waits on the stores: Apple's review (usually a few days, and it can ask for
  changes) and Google Play's 14-day closed test. The APK download doesn't wait.
- The owner sets up, once: the Apple Developer membership, a Google Play developer account
  ($25 USD once), and the signing secrets in GitHub (an Android upload key, Apple's
  distribution certificate and an App Store Connect API key). Nobody else holds them.
- Store listings need a privacy policy page, screenshots and a short description. In-app
  account deletion (required by Apple) already exists (Leave page, ADR 0133).
- An iPhone app as a full node uses the wasmi interpreter (iOS forbids JIT), so zome calls are
  slower there than on Android or a desktop; measured before submitting.
