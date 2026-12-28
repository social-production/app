# 0200. Calls find a way for the sound without a relay

Status: **proposed** (2026-12-28). UI only: no DNA hash change, no reset.
Builds on [0050](./0050-voice-calls-direct-signals.md) and [0181](./0181-calls-ring-a-closed-app.md).
The owner has ruled out a relay (TURN), so this is about direct paths only.

## Context
On 28 Dec 2026 calls connected but carried no sound. The call code of November (f6fc2cd6) and of
today (edca5e58) were run side by side: the real app, a local seed each, real Chromium at both ends
on simulated networks, a tone in the microphone, and the sound measured where it arrives
(`tests/net/calls.mjs`). Findings, with the full table in
[docs/plans/CALL-SOUND.md](../plans/CALL-SOUND.md):

- **No commit broke it.** November and today give sound, and none, on the same networks.
- **A mobile network with a new outside port for every destination** ("mobile" below) can't reach an
  ordinary home router: the port the STUN server saw isn't the port the other person gets, and the
  router lets in only what it was told to expect. ADR 0050 named this limit.
- **Lost signals were always a weakness.** A candidate is sent once; when it is lost, the call
  connects and stays silent. The answer was never repeated either.
- **A path that broke during a call was never looked for again.**

## Decision
- **Offer the likely next ports** (`domain/callPorts.ts`). Many mobile networks hand out ports in
  sequence. Two STUN servers on different ports show it: they see neighbouring ports for one socket.
  The device then offers the 16 ports after them too, as ordinary candidates. The home router
  opens for each, and the phone's own check arrives on one of them. The other side needs no update.
  On other networks both servers see the same port, and nothing extra is sent.
- **A second STUN server, on another port:** Cloudflare's, beside Google's. By itself it helps
  nobody; it is what gives the sequence away. Like Google, Cloudflare then sees the address of a device
  that makes or answers a call, and nothing about the call or the other person.
- **Say it again until there is a path** (`features/calls/callPath.ts`). Every 2.5 s, at most 12 times,
  both sides repeat their candidates in one signal, and the caller repeats its offer until the answer
  is here; the callee answers a repeated offer with the same answer.
- **Try again when a path fails** (an ICE restart): the caller sends a new offer with a `round`, up to
  three times, and again after any path that worked. The notice stays until there is sound.
- **One question about someone's devices serves a burst** (5 s, `holo/signals.ts`). Since ADR 0175
  every signal first asked the network for them, which can take 1.5 s on a phone.
- **A private record of a silent call** (`services/callPathRecord.ts`): this device keeps, for the last
  try that failed, how many candidates of each kind went out and came in, the pairs' states and the
  number of checks. No address, name, time or content; it is sent nowhere. Nothing shows it yet,
  because that needs a design.

## Consequences
- An app from before this still works with a new one. It ignores later rounds, and gets a repeated
  candidate one at a time.
- Still no sound: a network that picks ports at random, and most calls between two busy mobile
  networks. The notice says so.
- A call from a mobile network sends about 20 small signals more at its start.

## Rejected
- **A relay:** the owner's decision.
- **Guessing ports always:** pointless on most networks, and a burst of checks to closed ports.
- **More than 16 guesses:** each is one more port the other router has to open; a busier network is
  caught by the next try.
