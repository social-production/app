# 0193. A new phone's first minutes: ready before it asks, names when they come, zomes compiled ahead

Status: **accepted** (2026-12-25). No DNA hash change, no reset.

## Context
Three things seen on a Galaxy S26 on 25 Dec with the build of ADR 0187: a project opened for the first
time said "Started by …" and "Unnamed, Unnamed and 3 more"; that opening took 9.4 s; and a later cold
start logged 50 failed reads in half a second.

All three were rebuilt with the real app (Linux, under xvfb) in a network namespace of its own,
180 ms and 20/5 Mbit/s from a local seed that holds a copy of the live project. The app logged the
phone's own lines and the page said the same words.

**Failed reads.** iroh can reach a peer through the relay before it has settled on its own home
relay. The connection opens, but this node has no address to introduce itself with, so it gives up.
ADR 0187 lets every waiting message fail with the dial it waited for, which made one early dial
fail all of them. It isn't the cause: with that taken out, 49-50 of 50 messages sent right after the start
still failed on a fast link, each after an early dial of its own.

**Lost questions.** The test for this (`cold_start`) found another cause. A Holochain node answers 4 questions
at a time and drops the rest without a word, so the asker waits 3 s to ask again. And a dial made the
moment the address is known came before this device had signed its new card, so it introduced nobody
and the peer ignored it until it next asked the bootstrap server.

**Names.** The page showed as soon as the project was read, and wrote "Unnamed" for a name it didn't
have *yet*. The names did come, 5-6 s later: `get_people` made about five trips to the network for
each person, one after another.

**Slowness.** Mostly not the network. Holochain compiles a zome on its first call and keeps the result, so
a new phone, or one that was just updated, compiles each zome when somebody first needs it. Opening a
project needs governance, the largest. With everything else already on the device that was 3.6 of
3.8 s; the next opening took 0.2-1.1 s for the same reads. The rest was trips in a row: per proposal
its votes, then outcomes, then challenges.

## Decision
- **Wait for our own address, then dial** (`kitsune2_transport_iroh`, `own_address`): 10 s at most, all
  messages side by side. Without an address they fail with "not tried", and the peer isn't marked
  unresponsive: it did nothing wrong. A dial that fails is still shared (ADR 0187).
- **Questions wait their turn** (`holochain_p2p`, `answer_in_turn`): still 4 at a time, with up to 512 in line for
  3 s, after which the asker asks again anyway.
- **An introduction waits for this device's own card** (`with_own`), 1 s at most.
- **A read that reached nobody is asked again** after 0.4, 1.2 and 3 s (`holo/askAgain.ts`), in the one place
  all calls pass. Never a write, and not after 12 s. A picture that wasn't found is no longer remembered as missing.
- **"Unnamed" means it.** Names show as they come (`services/names.ts`), "…" stands in until then, and an
  answer without a profile is asked twice more before it is believed.
- **Zomes are compiled ahead** (`native/src/compiling.rs`, `Conductor::compile_ahead`), from the app's
  start and one at a time. On a new phone that is while the person writes their words down. A call
  that needs one meanwhile waits for that same compile. It takes half the cores at low priority: at
  full pace the home screen of a virtual phone stopped answering, and nobody could sign up there.
- **Lists are read together.** `migrate_origin::look_ahead` asks for all the lists a call will need at once.
  Only calls that write nothing use it. `get_people` reads everyone's at once, and `active_among`
  leaves other people's links out before looking up who made them. No new calls between zomes.
- **A page opened for the first time shows once its project is read**; votes, plans and the fund
  follow. Until they are here nothing can be proposed.

## Measured
A new phone signs up, pausing 30 s at the words, and opens the project 5 s later. Three runs each, in
turns, on a 4-core computer:

| | Before | All but the lists | All of it |
|---|---|---|---|
| "Create account" until signed in | 24.8-29.6 s | 2.9-3.3 s | 3.0-3.3 s |
| The page's text | 19.6-24.4 s | 3.2-4.3 s | 2.1-2.2 s |
| Everyone's names | 24.7-30.8 s | 8.3-9.4 s | 3.7-3.8 s |
| "Unnamed" shown | 3 of 3 | 0 of 3 | 0 of 3 |

Without the pause, one run each: signed in after 25.8 and 6.1 s, text after 20.9 and 5.8 s.

These were taken before the changes to questions and introductions, and with compiling at full pace.
On the final version (another start of the seed, other closed phones still listed):

| Pause at the words | Runs | Signed in after | Text after | Names after |
|---|---|---|---|---|
| 75 s | 4 | 2.3-3.1 s | 2.1-2.4 s | 3.3-3.5 s |
| 30 s | 3 | 2.8-6.8 s | 2.1, 2.1 and 14.4 s | 3.2, 3.6 and 15.7 s |
| 20 s | 5 | 4.5-6.6 s | 8.7-16.2 s | 10.4-17.6 s |
| none | 1 | 9.0 s | 15.7 s | 17.7 s |

With a short pause the page waits for the compiling to finish (about 62 s in all). The 14.4 s after a
30 s pause isn't explained; a run before compiling was slowed down had the same (13.8 s, 1 of 7). Two
things tried against it showed no gain and were left out: compiling a page's zomes first (signing up
then took 13-16 s), and treating an answered question like an answered ping.

Reads right after a start: 5 log lines about failed dials in each of 5 starts before, none in 5 starts after.

| Scenario, zomes compiled beforehand (one run each) | Without the last two | With them |
|---|---|---|
| `cold_start`: 40 reads right after a start | 26.9 s | 3.3 s, none failed |
| `first_contact`: until the seed answers, per network | 0, 10 and 2 s | 1, 1 and 1 s |
| `closed_devices`: writing the name beside 2 closed devices | not run | 0.2-1.7 s |

## Consequences
- The first start after an install or an update uses the processor for a while (20 zomes, 62 s here on
  2 of 4 cores).
  How that feels on a phone wasn't measured. Peak memory was no higher (2.2 against 2.4 GB here, one run each).
- iPhones interpret zomes, so there is nothing to compile there.
- The first opening may show the plan count and a fund a moment after the text.
- Someone who really has no name shows as "…" for about 4 s first, once per start.
- A network that announced itself after the connection was made is still only known once the seed next asks
  the bootstrap server (10 s, ADR 0178). Someone who opens a project within seconds of signing up can
  wait for that too. Introducing a device again on an open connection would end it, but apps
  installed today would close the connection on such a message.
- The seed and other people's apps drop questions until they are updated too.
- `first_contact` and `closed_devices` now compile the zomes before the clock starts.
