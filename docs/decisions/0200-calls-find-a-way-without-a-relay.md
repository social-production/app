# 0200. Calls find a way for the sound without a relay

Status: **accepted** (2026-12-28, tried on real phones 29 Dec). UI and the Android app: no DNA hash change, no reset.
Builds on [0050](./0050-voice-calls-direct-signals.md) and [0181](./0181-calls-ring-a-closed-app.md).
The owner has ruled out a relay (TURN), so this is about direct paths only.

## Context
On 28 Dec 2026 calls connected but carried no sound. The call code of November (f6fc2cd6) and of
today (edca5e58) were run side by side: the real app, a local seed each, real Chromium at both ends
on simulated networks, a tone in the microphone, and the sound measured where it arrives
(`tests/net/calls.mjs`). Findings, with the full table in
[docs/plans/CALL-SOUND.md](../plans/CALL-SOUND.md):

- **No commit broke it.** November and today give sound, and none, on the same networks.
- **A device on the phone's own hotspot can't be heard by that phone.** The guest's packets reach the phone, but
  Android ties the page's sound to the mobile network, so the phone's replies leave over mobile data and are lost.
  This fits what was measured with a real phone: 81 checks sent, none answered.
- **Two phones on mobile data can't find each other.** Such a network takes a new outside port, the next
  number, for every destination. The port the STUN server saw is then wrong for the other person. The same goes for
  a phone on mobile data and a home router.
- **Lost signals were always a weakness.** A candidate is sent once; when it is lost, the call
  connects and stays silent. The answer was never repeated either.
- **A path that broke during a call was never looked for again.**

## Decision
- **Doors on the phone's own hotspot** (`native/hotspot`, `native/src/call_doors.rs`). For the length of a call the
  Android app listens on the phone's other private addresses, and passes packets to and from the call's own
  socket inside the phone. The address is offered as an ordinary candidate. The sound goes straight between the
  two devices over the hotspot. A page can't do this, so the phone that shares needs the app.
- **Offer the likely next ports** (`domain/callPorts.ts`), when a router changed the device's port: 32 as ordinary
  candidates. **One side counts up and the other down.** If both counted up they would run side by side and
  miss as soon as another customer took a number; in opposite directions they cross. Whether they cross on a number
  depends on odd and even, so some of the later tries have one more.
- **No other server is asked.** Google's STUN server alone, as before, is enough for this.
- **Say it again until there is a path** (`features/calls/callPath.ts`). Every 2.5 s, at most 12 times,
  both sides repeat their candidates in one signal, and the caller repeats its offer until the answer
  is here; the callee answers a repeated offer with the same answer.
- **Try again when a path fails** (an ICE restart), or when there is none 6 s after the answer: the caller sends a
  new offer with a `round`, up to five times, and again after any path that worked. The notice shows from the
  second new try until there is sound.
- **One question about someone's devices serves a burst** (5 s, `holo/signals.ts`). Since ADR 0175
  every signal first asked the network for them, which can take 1.5 s on a phone.
- **A private record of a silent call** (`services/callPathRecord.ts`): this device keeps, for the last
  try that failed, how many candidates of each kind went out and came in, the pairs' states and the
  number of checks. No address, name, time or content; it is sent nowhere. Nothing shows it yet,
  because that needs a design.

## Consequences
- **Both sides need the new version** for mobile data to mobile data. For a hotspot only the phone that shares does.
- **Still no sound:** a hotspot shared by a phone that uses the website instead of the app, a mobile network that picks ports at
  random, and now and then two mobile networks that miss each other on every try.
- Between two mobile networks sound can take half a minute.
- While a call lasts, any device on the phone's hotspot can send packets to the call's socket. The call accepts only
  what carries this call's own password and keys, as at every address it offers.
- **Still not seedless:** somebody outside has to tell a phone its outside address, and that is Google. A computer
  of the network's own with a public address could, one day.

## Rejected
- **A relay:** the owner's decision.
- **A second STUN server (Cloudflare):** it would show this kind of network, but guessing whenever the port was changed
  does as well, and it was one more company to lean on (the owner, 28 Dec).
- **Both sides counting up:** none of 8 calls between two busy mobile networks had sound.

## Addendum (28 Dec 2026): the first real calls were still silent
The owner called from the Android app (0.1.172) to a phone on the website: over the hotspot and with both on mobile data. "No audio"
both times. The lab models Android's routing, not its permissions.
- **Hotspot, the likely reason:** from Android 17, an app that targets it needs `ACCESS_LOCAL_NETWORK` to send to or receive from
  devices near it, and blocked packets give no message. The app targets it (`targetSdk 37`) and never asked. It asks now, in the
  first call that has a door (`NearbyBridge.kt`). Google's pages don't say whether a phone's own hotspot counts.
- **Both on mobile data:** not explained. A silent call now shows its record in one line under the notice, on both phones:
  `> sent | < received | checks sent/answered/received | + how far the outside port moved between tries | near=Android's permission`.
- The microphone sheet came before every call, because Android's page is told "prompt" for ever. The app now
  remembers that the microphone worked.
