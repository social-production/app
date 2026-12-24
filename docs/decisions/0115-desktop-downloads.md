# 0115: Desktop downloads from a rolling prerelease

Date: 2026-11-19. Status: accepted.

## Context

The owner asked for download links on the About page for every kind of device. The desktop
builds (ADR 0021, 0090) were only CI artifacts: they need a GitHub login and expire after
7 days. There is no native phone app yet (ADR 0020: iOS is blocked), but the web app installs
from the browser on Android and iPhone.

## Decision

- `desktop.yml` gains a `publish` job on main (pushes and nightly) that uploads each platform
  that built to one prerelease tagged `desktop-latest`, under fixed names:
  `social-production-windows.exe`, `social-production-macos.tar.gz` (Apple silicon),
  `social-production-linux.tar.gz`. A platform that failed keeps its last good file.
- The About page's "Get the app" card links to
  `releases/download/desktop-latest/<name>`, puts the visitor's own device first, and tells
  phone users how to install the web app (Chrome's Install app, Safari's Add to Home Screen).
- They are called previews and say they are unsigned, so Windows SmartScreen and macOS
  Gatekeeper warn. Signed installers (Tauri bundles) are a later step.

## Consequences

Links are stable and need no login. Each build replaces the last, so there is no version
history until real releases start.

## Update, 23 Dec 2026: Android too
- The About page links to the signed APK that `phones.yml` publishes to `android-latest`, next to the way to install from Chrome. The file is 53 MB (ADR 0173). `phones.yml` refuses to publish one over 80 MB or with more than one kind of chip.
- A phone build under way is no longer cancelled by the next merge, so the download keeps up on busy days.
- **An installed APK doesn't update itself:** people download it again and install over the old one, which keeps their account. Google Play will do this once the app is there.
- **When the app is in Google Play and the App Store,** their links join these rows, and the direct APK stays (owner).

## Update, 24 Dec 2026: Windows gets the installer
The About page linked to the bare program (131 MB), which the owner found "not like a proper program".
It now links to `social-production-windows-setup.exe` (57 MB), which `desktop.yml` already published for updates.
