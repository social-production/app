# Sound relays run by members (plan, 28 Dec 2026)

**Status: agreed by the owner. Steps 1 to 4 are built (ADR 0201), step 5 too, not live yet (ADR 0209).** It carries out the last line of
[ADR 0150](../decisions/0150-push-relays.md): "audio relays for calls behind strict networks follow the same
approved-relay idea later". It comes after the direct calls of PR #647 (ADR 0200), and doesn't replace them.

## In plain words
- Two phones always try to reach each other directly first. Over a hotspot, or at home, they do, and no relay is used.
- If there is no sound after about 3 seconds, a computer of the network passes the sound along. If a
  direct way is found later, the call moves to it.
- The relay is the seed, or any member's always-on computer the members approved. There is no company in it, and
  if one stops, the next call uses another.
- The relay can't hear the call.

## What a relay learns, and what it costs
| | |
|---|---|
| Can't learn | what is said: the two phones encrypt the sound between themselves, with keys the relay never has |
| Does learn | both phones' internet addresses, when the call was and how long |
| Data for the relay | about 70 to 100 MB for an hour's call, in and out together (estimate) |
| Data for each phone | about 35 to 50 MB an hour, a little more than a direct call |

The relay isn't told names or account keys. Someone who runs a relay **and** knows a person's address could still
work out who calls whom, which is why members approve relays, and why a person can switch them off.

## The owner's decisions (28 Dec 2026)
1. **Who may run one:** only computers the members approved by vote, as for waking phones. The seed is the first.
2. **On for everybody,** with a switch in Settings, "Only call directly".
3. **The call screen doesn't say** when a relay is used: not necessary.
4. **When to build:** after real calls with PR #647 show how often direct calls fail.

## How it would work
1. **The relay itself** is a TURN server, the kind browsers and the Android app already know how to use, so the
   calling code keeps its present shape. There are ready Rust building blocks (`turn-server` has TCP and TLS); which one to take is
   settled in step 1. It runs inside the gateway, and later inside the desktop app beside "meeting point".
2. **Both phones use the same relay.** The caller picks it from the approved ones that answer fastest, and tells the
   other side in the call's own messages.
3. **It passes sound only between two people in one call.** It never forwards to any other address, so nobody
   can use it as a way into the computer's own network or out to the internet.
4. **A pass for each call:** the relay gives a member's app a pass for a few minutes, renewed while the call lasts. Limits
   on calls per member and on speed keep one person from using it up.
5. **Finding relays:** approved ones are listed in the directory, like those that wake phones.

## Where one can run
| Computer | Can it? |
|---|---|
| the seed on Railway | Yes, through its TCP proxy. Railway documents no UDP, so sound goes over TCP there: fine normally, choppier when the connection is bad |
| a small rented server or a Raspberry Pi with an open port | yes, over UDP too: the best kind |
| a home desktop | if its router opens a port for it. The app's test for this covers TCP only and has to learn UDP |
| a home desktop behind a mobile or shared address | no |
| a phone | no |

**A step towards seedless:** a relay reachable over UDP can also tell phones their outside address. With a few of
those, calls no longer need Google for that. The seed on Railway can't do this part.

## Steps
| # | What | Done when |
|---|---|---|
| 1 | Trial: a relay in the network lab (`tests/net`), over UDP and over TCP | the pairs with no sound today, random ports included, have it within 5 s; sound still works with some packets lost |
| 2 | The seed runs one, behind a switch, with passes and limits | a call between two mobile networks through the seed; attempts to reach any other address are refused, in a test |
| 3 | The app uses it: direct first, relay after 3 s, back to direct when possible | the lab's table; hotspot and home calls never touch the relay |
| 4 | Settings switch, all languages | the owner has approved a drawing |
| 5 | Members' computers: approval, the directory's list, the desktop part, the UDP test | a call goes on through a second relay with the seed switched off |
| 6 | Relays answer the address question; Google becomes the last resort | the lab's table with Google unreachable |

**Step 5 as built (30 Dec, ADR 0209):** the drawing is `docs/mockups/members-relays.png`. A phone writes its own pass, sealed to the relay's key, so
point 4 above ("the relay gives a member's app a pass") holds only for the seed. TCP only: the UDP test isn't built. Tried with the real desktop
app as the relay and two browsers whose networks can't reach each other, the seed's relay off: sound after 4 to 5 s
(`tests/desktop/passes-calls.mjs` with `tests/net/plan-relay.json`).

Step 4's drawing: `docs/mockups/only-call-directly.png` (approved 29 Dec; its note says that more calls will **fail**).

**Step 5 and a reset (rules read on 29 Dec, not tried):** no reset if one vote covers both jobs, waking phones and passing
calls on: the vote is the push relays' own, and the address goes in a note like the meeting points'. A vote of its own for
calls would need new network rules, and so a **network reset**. The owner chose one vote (29 Dec).

## Risks
- **The seed's bill and load:** many long calls at once would show. The limits in step 2 come first.
- **Sound over TCP** may be poor on weak mobile connections. Step 1 measures it before more is built.
- **Only one relay at first** (the seed) is a single point of failure, but only for calls that fail anyway today.

## Rejected
- **A company's relay:** the owner's decision.
- **Any computer without approval:** quicker to grow, but a stranger could then collect who calls from where.
- **Sending the sound through today's message relay:** browsers can't use it for calls, and we would have to build
  what WebRTC already does (timing, lost packets, echo).
- **Always using a relay:** quicker to start, but every call would cost somebody data and show them both addresses.
