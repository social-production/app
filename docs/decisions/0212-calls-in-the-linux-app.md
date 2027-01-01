# 0212. The Linux app brings its own call engine

Status: **accepted** (2027-01-01). Native and UI only: no DNA hash change, no reset.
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

## Checked (GitHub's computers, made-up sound devices, 1 Jan 2027)
- `tests/desktop/calls.mjs`, two accounts on the live network: a browser calls the real app (1.2 s from Accept to the running timer), then the app calls
  the browser, which may use nothing but the relay. Sound measured both ways each time.
- `services/call_engine/call.mjs`, with the bare engine (`linux-calls.yml`, minutes), the real app and the AppImage people download (`desktop.yml`): sound
  both ways, and with the speaker beside the microphone no more echo than a browser leaves: 4 calls of 4, from the first seconds.
  With a beep each second instead of speech the engine learned the echo in only 2 calls of 4 (a browser in 4): tests use speech.
- `tests/ui/callEngine.test.mjs`: the page's call code on the engine, also when the engine stops in the middle.

## Consequences
- The AppImage grows by 8 MB, to 165. The engine isn't started before the first call, so the app's start is the same.
- The engine's security fixes come with LiveKit's releases, so its version needs looking at with each of ours.
- Not tried yet: a real microphone and speaker.
