# 0173. A page asks for less, and signing up takes its turn

Status: accepted (23 Dec 2026). No DNA hash change, no reset.

## Problem
After ADR 0167 the server answers quickly, so most of what is left is waiting for messages to cross the world: about 0.3 s there and back between Melbourne and the seed. A page waited for several of these one after another, and asked 23 to 32 questions, many of them twice.

Separately, creating an account on a busy node could fail with "database is locked". The conductor's one database takes a small write for every zome call. Installing an account reads there and then writes in the same transaction, and SQLite refuses the write if a call's landed in between (error 517).

## Decision
**Questions the app can answer itself**
- Who you are (`my_agent`) comes from the open session. A guest isn't anyone, so the server isn't asked.
- The commons cell is looked up once per connection, not once per project.
- Which network a project is on never changes: a listing's id is the hash of what it says. The feed already says it, so it is kept on the device (`services/listingSeeds.ts`, the newest 400).
- A guest's repeated reads are shared, as a signed-in person's already were (ADR 0159).

**Questions asked together**
- `get_people` (directory, coordinator only) answers profile and standing for up to 50 people at once. `getPerson` gathers everyone asked for in the same moment. An older server is asked one by one, as before.

**Things done at the same time**
- A browser that was signed in opens its socket from `index.html`, before any code runs, and the client takes it over (`holo/earlySocket.ts`). It used to wait for the code and for the server's first answer. The socket carries nothing until the client identifies itself.
- Your own support marks are read with the feed, not after it.
- A project or event page this device has a copy of (ADR 0160) shows before the connection is made. What you do on it before then waits.

**Round trips a browser adds**
- `index.html` connects to the seed, and fetches the opened page's own code, before the app starts (`ui/early.mjs`, run after the build). The browser used to learn of that code only once the app had started.
- The two calls every page opens with (`/session/resume`, `/public/read`) are sent as plain text. Labelled as JSON, a browser first asks the other site for permission. The gateway reads the body whatever its label (`routes/plain_json.rs`); these routes use no cookies and already allow every site. For the other calls that permission is now remembered for as long as the browser allows.

**Signing up**
- Changes to the conductor's state wait in the same line as the nonce writes (`CONDUCTOR_WRITES` in the vendored `conductor.rs`, extending ADR 0162), so nothing can land in the middle of one. Desktops and phones get this too.

**The Android download**
- It held the app three times, for three kinds of chip, uncompressed, with the names of all its functions: 409 MB. The APK now has 64-bit ARM only, stripped and compressed. The bundle for Google Play keeps all three, and Play sends each phone its own.
- A phone with a 32-bit chip can't install the APK. It can use the website, and later Play.

## Measured
Signed in on a local seed (debug build) with 290 ms added to every round trip and more to open a connection, code already in the browser, 2 or 3 tries each:

| | Before | After |
|---|---|---|
| Open the site on a project not seen before | 3.7 s | 2.2–2.8 s |
| Open the site on a project seen before | not timed | 0.5 s |
| Tap a project in the feed | 0.8–1.3 s | 0.8 s |

Sign-up: with 16 callers busy, 23 of 60 state changes were refused before and none after (`tests/scenarios/tests/busy_sign_up.rs`).

## Not done
- Home still waits for the connection, because it must not show cards that then change places (owner, 15 Dec).

## Correction (2026-12-24)
Leaving out the function names (`CARGO_PROFILE_RELEASE_STRIP`) was set for the whole of `phones.yml`, so it
also reached the zomes: the `zome` profile inherits `release`. Their bytes changed, and with them all three
DNA hashes. Every Android app built between 23 Dec, 3 pm Melbourne, and this fix was on a network of its own:
the feed showed (it comes from the seed over HTTP), but no project page opened, and nothing written on the phone reached
anyone. Found on the first real phone. The setting is now only in the jobs that build the app,
`build-zomes.sh` ignores such settings, and both app builds stop when a DNA hash isn't the one in
`happ/dna-hashes.txt`.
