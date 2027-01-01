# 0212. The Linux app brings its own call engine

Status: **proposed** (2027-01-01; accepted once the real app has called a browser). Native and UI only: no DNA hash change, no reset.
Builds on [0050](./0050-voice-calls-direct-signals.md), [0201](./0201-a-relay-for-calls.md) and [0209](./0209-members-computers-pass-calls-on.md).

## Context
The Linux app shows its pages through the system's WebKit, which has no calls in it: `RTCPeerConnection` is missing with every
setting on (2.52.6). Windows, Mac, Android and all browsers bring their own. The owner wants calls there before the launch.

## Decision
- **Google's engine, the one browsers use**, through LiveKit's `libwebrtc` crate at a fixed version, in `services/call_engine`. It takes
  the computer's microphone and speaker itself and handles echo and noise. The other way, Rust parts (`str0m`, `cpal`, `opus`), has no echo handling.
- **The page sees a browser's `RTCPeerConnection`** (`ui/src/lib/holo/callEngine.ts`), only in the Linux app and only where WebKit has none. Ringing,
  finding a way, relays, members' relays and "Only call directly" run unchanged. If WebKit brings calls one day, it is used instead.
- **The page never gets the sound**: no microphone in WebKit, no permission question, no choice of output there. Muting switches the engine's track off.
- **No microphone stays open behind the page**: a page that loads again and an app that closes end every connection.
- **A program of its own beside the app** (`call-engine`, in the AppImage too), started by the first call and asked over its input and output. In one
  program it doesn't link: Google's engine and Holochain bring the same encryption library in two versions (tried, 1 Jan 2027). If it stops, the
  call fails and the app goes on. Its crate is outside the workspace, because its build downloads the engine from LiveKit's GitHub release; only
  `desktop.yml` and `linux-calls.yml` build it.

## Checked
- `.github/workflows/linux-calls.yml`: the bare engine on a call with Chromium, with made-up sound devices: sound both ways, and its echo.
- `tests/desktop/answers-call.mjs`, in `desktop.yml`: the same with the real app, and with the AppImage people download.
- `tests/ui/callEngine.test.mjs`: the page's call code on the engine.

## Consequences
- The Linux download grows. The engine's security fixes come with LiveKit's releases, so its version needs looking at with each of ours.
- Not tried yet: a real microphone and speaker.
