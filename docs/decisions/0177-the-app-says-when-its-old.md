# 0177. The installed app says when a newer one is out

Status: accepted (2026-12-23, owner)

## Context
The desktop app could update itself, but only from Network › This device, which nobody opens to look
for that. The Android app from the About page said nothing: people had to know to download it again.

## Decision
- Both ask as they open, and when you come back to them (at most once an hour): "A new version is
  ready", with one button. Closing it holds for that version for a day.
- **Desktop:** the button does what Network › This device does (ADR 0134).
- **Android:** CI publishes `android.json` with the build's number beside the APK. The app compares it
  with its own and opens the APK's address in the phone's browser; Android then asks before
  installing. The address is fixed in `UpdateBridge.kt`, so a page can't send anyone elsewhere.
- Only the APK is built with `SP_DIRECT_UPDATES`. The bundle for Google Play, and any iPhone app, never
  ask: the stores update theirs and don't allow another way.

## Consequences
- An Android app installed before this has to be downloaded from the About page once more.
- Android keeps the account and data when the newer app is signed with the same key, which CI's
  builds are.
