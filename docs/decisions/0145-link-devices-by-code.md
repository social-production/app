# 0145. Link a device by QR code or three words

Status: accepted (2026-12-09, owner-approved mockup)

## Context
Pairing a device meant copying a 53-character agent key from one screen to the other
(ADR 0024), and a new browser could only sign in by typing all 24 words. The owner asked
for QR linking both ways, with a typed fallback for a camera that won't work or two
computers.

## Decision
The gateway keeps short-lived codes in memory (`services/gateway/src/auth/linkcodes.rs`):
three words from a list of 256 (16.7 million codes), each valid for five minutes and once.
A QR code holds the same words as a link to `/link-device?code=…`, so a phone's own camera
opens it too.

- **Sign in a new browser (flow A).** The signed-out browser makes a signing key and asks
  `POST /account/link/wait` for a code, then polls `/account/link/collect`. On a signed-in
  browser, Settings › Devices › Link a device scans or takes the words, shows the waiting
  device's name ("Firefox on Windows"), and on Link it calls `/account/link/approve` with
  its device secret. The gateway then opens a session for the waiting browser's key on the
  same hosted agent, exactly as a phrase log-in would (ADR 0128): one agent, nothing forks.
- **Pair another device (flow B).** Any device can show its own key as a code
  (`/account/link/key`, Settings › Devices › Show my code). The main device scans or types it
  and writes its half of the `DeviceLink`; the other device confirms as before (ADR 0024).

A code alone signs nobody in: the approving device has to be signed in and its person has to
tap Link it after seeing which device asks. Guessing is limited by the gateway's per-IP
sign-in limit. The desktop app can pair devices but can't sign a browser in, because its
agent isn't hosted by a gateway; it says so and points to the 24 words.

## Consequences
A gateway restart drops codes in flight; people ask for a new one. No zome or DNA change.
