# Calls in the Linux app (owner, 1 Jan 2027: before the launch)

**Done, 1 Jan 2027: [ADR 0212](../decisions/0212-calls-in-the-linux-app.md).** The first way below, as a program of its own beside the app. Left: a real microphone (the owner's PC).

The Linux app shows the same pages as the others through the system's WebKit, and that one has no calls
in it (`RTCPeerConnection` is missing with every setting on; tried with 2.52.6). Windows, Mac, Android and
every browser bring their own. So the Linux app gets its own engine, in `native/`, Linux only.

**Where it plugs in:** `ui/src/lib/services/callMedia.ts`. Everything around a call (ringing, finding a way,
relays, "Only call directly", the screens) asks only for a `CallMedia`. `createCallMedia` gives the browser's
where there is one, and on Linux one that hands each question to the native side. No page changes, and
`canCall` becomes true there.

**To choose first, with a small trial of each:**
1. Google's own engine through the `libwebrtc` crate: what browsers use, with echo and noise handling and
   choosing the microphone. Large, and made with its own compiler; whether it builds into the AppImage is open.
2. Rust parts (`str0m` or `webrtc`, `cpal`, `opus`): smaller, but echo handling has to be added and tuned.
The first wins if it builds; without good echo handling a call over speakers is unpleasant.

**Steps:** (1) the trial: a bare program on Linux in a call with Chromium, sound measured both ways.
(2) The native side and its `CallMedia`. (3) The port guesses and doors of ADR 0200 and the relays of
0201 and 0209 with it. (4) The real Linux app calls a browser and is called, in `tests/desktop`, also through a
relay. (5) The size and start of the app before and after. (6) A real computer with a microphone: the owner's PC.
No network reset: nothing in the zomes changes.
