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

## Which networks give sound

| Between | November | Now | Fixed |
|---|---|---|---|
| two devices on the same Wi-Fi | sound | sound | sound |
| home and home | sound | sound | sound |
| open and home | sound | sound | sound |
| mobile and open | sound | sound | sound |
| **mobile and home** | **none** | **none** | **sound**, 2–3 s |
| the same, called from home | none | none | sound, 3 s |
| mobile and firewall | none | none | sound, 2 s |
| mobile (by port) and home | none | none | sound, 2 s |
| busy mobile and home | none | none | sound, 2 s |
| crowded mobile and home | none | none | sound after 17 s, on a second try |
| mobile and mobile | none | none | sometimes: 4 of 7 calls |
| busy mobile and busy mobile | not run | not run | none in 60 s (1 call) |
| mobile, random, and home | none | none | none |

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
| a second STUN server alone | nothing (bare WebRTC test: mobile and home still none) |
| offering the likely next ports | every "mobile" row but the crowded and random ones |
| repeating until there is a path | the lost candidates and the lost answer |
| trying again after a failure | the crowded mobile row, and changing networks in a call |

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
- **Only one STUN server:** it hid what kind of network this is.

## What this doesn't show
- **Not proven:** that the two real phones failed for this reason. It fits: the measured hotspot path behaves like
  "mobile", and the phone offered one host and one outside address. The other person's network isn't known.
- **Why it worked in November** isn't in the notes. The Android app closed at once until 24 Dec, so
  those calls were between browsers. A comment in the code from 23 Nov already quotes the owner on "calls connecting but
  not actually allowing talking".
- **Not tested:** real phones, the Android app's WebView, Safari on the iPhone, a page in the background,
  IPv6, two separate Holochain nodes (both browsers used one seed), and an account asleep on the seed.

## What settles it
One call between two phones on the **same Wi-Fi**, then the same call with one on **mobile data**. Sound in the first and none
in the second means the networks. No sound in either means something this didn't find.

## Showing the record (needs a design, not built)
After a silent call the device keeps the kinds and states under `sp.call.last-no-path`. Proposal: on the call
screen, tapping "No audio" opens a small sheet with three plain lines ("Your phone offered 1 local and 18 outside addresses",
"The other phone's arrived: yes", "Answers to 81 tries: none") and Copy.
