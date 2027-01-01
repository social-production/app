# Why calls connected without sound (28 Dec 2026)

The decision is [ADR 0200](../decisions/0200-calls-find-a-way-without-a-relay.md). This is the evidence.

## How it was measured
`tests/net/calls.mjs`: the real app in two real browsers (Chromium 1243), each in its own Linux network
namespace. A small program is the internet between them: the routers, the STUN servers and the way
across. **November** is f6fc2cd6 with the seed of that commit, **now** is edca5e58, **fixed** is this
branch with the seed of now. "Sound" means that energy from the other side's microphone tone arrived in
both directions (`totalAudioEnergy`), not that the call said it was connected.

The simulated networks:
- **open:** no router, nothing filtered.
- **firewall:** a public address that lets in only replies.
- **home:** one outside port for everyone; lets in only the address and port you have written to.
- **mobile:** the next outside port for every new destination, filtered in the same way. This is what was
  measured through the phone's hotspot. "Busy" and "crowded" are the same with other customers
  taking 5 or 50 ports a second. "By port" gives a new one only for a new destination port.
- **mobile, random:** a random outside port for every destination.
- **hotspot:** the other device is a guest of the phone's own hotspot. The phone is a real Linux kernel that shares its
  mobile connection, and what the page sends leaves over mobile only, as on Android. The page sees only the
  phone's mobile address, as was seen on the real phone.

## Which networks give sound

| Between | November | Now | Fixed |
|---|---|---|---|
| **a phone and a guest on its hotspot** | not run | **none** (2 calls) | **sound**, 1–2 s (6 of 6) |
| **mobile and mobile** | none | none | sound in 8 of 9 calls, 3–33 s |
| **busy mobile and busy mobile** | not run | none (3 calls) | sound in 7 of 7 calls, 2–18 s |
| mobile and home | none | none | sound, 1 s (3 of 3) |
| crowded mobile and home | none | none | sound, 2–3 s (2 of 2) |
| mobile (by port) and mobile (by port) | not run | not run | sound in 3 of 3 calls, 3–23 s |
| two devices on the same Wi-Fi | sound | sound | sound |
| home and home | sound | sound | sound |
| open and home | sound | sound | sound |
| mobile and open | sound | sound | sound |
| mobile, random, and home | none | none | none |

Four of the "mobile and mobile" calls were two customers of one carrier address, and count on the carrier
passing traffic back to itself. Many do; without it those two can't meet. The "by port" row was run with three new tries instead of five.

In November a failed call showed a running timer and no message. Now it says "No audio".

## What lost or late signals do (home and home, where the network is no obstacle)

| What happens | November | Now | Fixed |
|---|---|---|---|
| the first candidates of either side, or of both, are lost | none | none | sound, 4 s |
| the first answer is lost | never connects | never connects | sound, 4 s |
| the first offer is lost | never connects | sound, 5 s | sound, 4 s |
| the first accept is lost | never connects | sound, 5 s | sound, 4 s |
| candidates 4 s late | sound | sound | sound |
| candidates twice | sound | sound | sound |
| every signal up to 1.5 s late, so out of order | sound | sound | sound |
| caller and callee swapped | sound | sound | sound |
| a second call straight after the first | sound | sound | sound |
| the callee opens the app while it rings | sound | sound | sound |
| the first call after a page load | not run | sound | sound |
| the callee on two devices | not run | sound | sound |
| the caller changes from Wi-Fi to mobile in the call | silent for good | silent for good | sound, 18–19 s later |

Each cell is one call unless it says otherwise.

## What each part gains

| Part | Gains |
|---|---|
| a door on the hotspot | the hotspot row; nothing else does |
| offering the likely next ports | mobile and home |
| counting in opposite directions | two busy mobile networks: from 0 of 8 to 6 of 6 calls in a bare WebRTC test |
| new tries, sooner and with other numbers | the mobile calls that miss at first, and changing networks in a call |
| repeating until there is a path | the lost candidates and the lost answer |
| a second STUN server | nothing the rest doesn't do; not used |

## The suspects, one by one
- **Candidates sent once and never repeated:** true, in November too. It gives exactly a call that connects
  and is silent. Fixed. Whether it happened on the real phones isn't known.
- **Candidates that arrive before the offer or the answer:** kept and added later, in both versions.
- **Dropped by the new device checks** (`device`, `answeredBy`, `taken`, two devices, blocked callers): no.
  All candidates sent arrived in the present version. Unknown callers are turned away before a call, not in the middle of one.
- **A second connection or a second offer replacing the first:** no. There was one connection per call.
- **The microphone, the track and the offer in the wrong order:** no. It is the same in both versions.
- **Every signal asks the network first** (since d095c552): it can delay them, and late signals did no harm. It is asked
  once per burst now.
- **Only one STUN server:** no. A second one changed nothing.

## What this doesn't show
- **Not proven on the real phones.** The hotspot failure fits the measurement on one, down to the checks that were never
  answered. Android's routing was modelled, not run.
- **Why it worked in November.** The Android app closed at once until 24 Dec, so those calls were between browsers.
  A comment in the code from 23 Nov already quotes the owner on "calls connecting but not actually allowing talking".
- **Not tested:** real phones, the Android app's WebView, Safari on the iPhone, a page in the background,
  IPv6, two separate Holochain nodes (both browsers used one seed), and an account asleep on the seed.

## What settles it
Two calls with the new version, neither with Wi-Fi: the other phone on the hotspot of the phone that has the app, and then
both on their own mobile data (hotspot off).

## Showing the record (not built; since 1 Jan 2027 the call screen shows words instead of codes)
After a silent call the device keeps the kinds and states under `sp.call.last-no-path`. Proposal: on the call
screen, tapping "No audio" opens a small sheet with three plain lines ("Your phone offered 1 local and 33 outside addresses",
"The other phone's arrived: yes", "Answers to 81 tries: none") and Copy.
