# 0201. A relay for calls that can't connect directly

Status: **accepted** (2026-12-28, tried on real phones 29 Dec). Gateway and UI: no DNA hash change, no reset. Builds on
[0050](./0050-voice-calls-direct-signals.md), [0150](./0150-push-relays.md) and
[0200](./0200-calls-find-a-way-without-a-relay.md). The whole plan: [docs/plans/CALL-RELAYS.md](../plans/CALL-RELAYS.md).

## Context
The first real calls with 0200 were still silent. The owner agreed to relays run by the network's own computers, the
seed first, and no company's.

## Decision
- **The seed passes sound on** (`services/call_relay`, inside the gateway): a small TURN server over TCP, which browsers and the Android
  app know how to use.
- **It only joins the two phones of one call.** The addresses it hands out exist in its own table and nowhere else, so it can't be
  used to reach the computer's network or the internet. It opens no connection for anybody.
- **Direct first** (until 1 Jan 2027, see below). The first try goes without it. With no path about 2 s after the answer, both sides try again with it. The browser moves
  to a direct path by itself if one turns up.
- **A pass for each call** (`POST /call/relay`): each phone asks with the call's id, which only the two know. It lasts four hours.
- **Limits:** 400 phones at once, 8 per call, 24 kB a second for each (a call needs about 8), 1,000 passes a day for each internet address.
  A slow phone loses packets instead of getting them late.
- **Turning it on:** a TCP proxy to port 3478 on Railway's `seed-node`. The node reads the address Railway sets. Without it there is no
  relay, and calls work as in 0200.

## Consequences
- The relay learns both phones' internet addresses, when they talk and how much. It can't hear them.
- Its traffic counts on the seed's bill: about 70 to 100 MB for an hour's call (estimate).
- **A pass doesn't ask for an account yet.** Anyone can get one, but only to talk to somebody else who has the same call id.
- A restart of the seed ends relayed calls; the app then tries again.

## Sooner (1 Jan 2027)
On real devices on two networks the owner heard nothing for the first 8 to 9 s. Measured in the lab (`tests/net/calls.mjs`, 95 ms each
way to the seed), from Accept to sound:

| | before | after |
|---|---|---|
| A mobile network and a home | 9 s | 6 to 7 s |
| Two mobile networks | 10 to 12 s | 7 to 8 s |
| A direct way (two homes) | 2 s | 2 s |

- **The 2 s for the direct way are 2 s.** They were looked at only when something was said again, every 2.5 s.
- **The first try through a relay guesses no ports** (ADR 0200's likely next ports). The browser tries its ways one after the other, and
  the relay's waited behind a hundred that had just failed. Later tries guess again. The price: two mobile networks that would have met only at
  the second direct try now stay on the relay.

## From the first moment (owner, 1 Jan 2027)
"If the relay is usable and they are fine with it, use it straight away; if they don't want relays, obviously not." So the seed's relay is in
the first try when neither side has "Only call directly" on. The browser still looks for a direct way and takes it when there is one.
- **Nobody asks before both are known to be fine with it.** The invite, the accept and the offer say `direct` or `soon`. The caller asks the seed after
  the accept, the other phone on Accept. A seed that doesn't answer within a second doesn't hold the call up.
- **An app from before this** doesn't say `soon`: with it the call goes as above, direct first.
- **A member's relay** stays second: the caller first has to find one that answers.
- **The price:** the relay learns of every such call, also those that end up direct (both addresses and when, never the sound). The privacy page says
  so. And two mobile networks stay on the relay, since the first try through it guesses no ports.
- The switch thrown during a call counts from the next one.

From Accept to sound in the lab (95 ms each way to the seed; `tests/net/calls.mjs`, which looks once a second):

| | 31 Dec | direct first, sooner | relay from the first moment |
|---|---|---|---|
| A mobile network and a home | 9 s | 6 to 7 s | 4 s |
| Two mobile networks | 10 to 12 s | 7 to 8 s | 4 s |
| Two homes (still goes direct) | 2 s | 2 s | 3 s (the offer waits for the pass) |

## The switch "Only call directly" (30 Dec 2026)
- The last row of Settings › Privacy, off at first, kept on the device (`stores/onlyDirect.svelte.ts`). The owner approved the drawing.
- **Neither side uses a relay then.** A phone with a relay names the other's address to it, so the phone with the switch says
  `direct: true` in its accept and its offers, before either side asks for a pass. An app from before this doesn't know the word and still asks;
  with nobody to meet at the relay, that brings no sound.
- **A call that finds no way says so the same on both screens (owner, 1 Jan 2027):** "Couldn't connect", and under it: "Your networks wouldn't
  connect directly, and one of you has “Only call directly” on. Turning it off lets more calls through." It doesn't say who, though somebody who has it off
  can tell. When neither has it on: "Try again in a moment." Before, only the one who had it on was told, and the codes of ADR 0200 stood below;
  the device keeps those without showing them.

## Rejected
- **A ready-made TURN server:** it opens a socket for each phone and has to be told which addresses to refuse.
- **Using the relay from the start:** rejected on 28 Dec because it would then see every call; the owner chose it on 1 Jan, for everyone who
  hasn't turned relays off.

## Still to do
Members' computers with approval, UDP, and answering the address question instead of Google.
