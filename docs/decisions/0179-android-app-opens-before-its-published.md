# 0179. The Android app is opened on a virtual phone before it is published

Status: **accepted** (2026-12-24). No DNA hash change, no reset.

## Context
The owner installed the Android app and it closed at once, every time. All published versions did:
CI built and signed the app but never opened it.

Two crates each tell `ndk_context` about the app: `tauri-plugin-hc` 0.1.0 when the library loads
(`JNI_OnLoad`, written when Tauri's `tao` had stopped doing it), and `tao` 0.37 when the activity is
created. `ndk_context` allows one, so the second panicked in a function that can't unwind, and
Android closed the app. A virtual phone showed it on Android 11, 14 and 16.

## Decision
- `vendor/tauri-plugin-hc` is the crate without its Android start-up code; `tao` sets the context
  before any of our code runs. Drop the copy when a release of the plugin no longer does it.
- `phones.yml` has a job, `android-opens`, that installs the exact APK people download on an
  Android 14 emulator, opens it and checks it is still the same process a minute later
  (`tests/phone/opens.sh`). Nothing is published unless it passes.

- The page keeps clear of the clock, the navigation buttons and the keyboard (`ScreenEdges.kt`):
  Android draws apps behind them, and the first screenshot had the clock on top of our header.

## Consequences
- About 5 minutes more per Android build.
- It runs the ARM build through the emulator's translation, so it proves that the app starts, not
  how fast it is. Calls, camera and push still need a real phone.
