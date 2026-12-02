# 0134. Desktops update themselves from the desktop-latest release

Status: **accepted** (2026-12-02; the plan's C1, `docs/plans/LAUNCH.md` §4). Inert until the owner
creates the update key (`docs/DESKTOP_UPDATES.md`).

## Context
The desktop app was published as raw binaries on the rolling `desktop-latest` prerelease, all
numbered 0.0.1, so nobody's desktop could tell that a newer one existed. A group using it for
real can't reinstall by hand after every change.

## Decision
- **Tauri's updater plugin** (`tauri-plugin-updater` 2.14). `native/src/update.rs` has two
  commands: `check_update` (this version and a newer one, if published) and `install_update`
  (download, verify the signature, install, restart). It reads `latest.json` from the
  `desktop-latest` release.
- **Signed with the owner's key.** The public key is compiled in from `SP_UPDATER_PUBKEY`
  (a repository variable). A build without it, like any local build, never updates itself and
  says so. The private key and its password are repository secrets used only by CI.
- **CI, only when the key exists** (`desktop.yml`, `UPDATES`): every main build is numbered
  `0.1.<run number>` (root `Cargo.toml` and `tauri.conf.json`), builds the signed bundle for its
  platform after the smoke tests (Linux AppImage, macOS `.app.tar.gz`, Windows NSIS setup), and
  the publish job writes `latest.json` with each platform's signature and uploads it all to
  `desktop-latest`. Without the key the workflow does what it did before.
- **The person decides when.** The Network page's This device card shows "Version 0.1.42 · up to
  date", or "Update to 0.1.45 and restart". No silent restarts: a restart stops the conductor.

## Consequences
- Desktops installed from the old raw binaries don't update; they install once from the new
  bundles (the About page's links move to them when the first signed build is out).
- Linux updates work for the AppImage only (Tauri replaces the AppImage file).
- Losing the private key means no more updates for existing installs until people reinstall:
  the owner keeps a backup.
- Still unsigned for the operating systems (no Apple or Windows code-signing certificates), so
  first installs show the "unknown app" warning (LAUNCH.md §4's optional item).
- An update that changes integrity needs the migration (ADR 0131); coordinator-only updates
  are already applied in place on start (ADR 0127).
