# 0208. The zomes the first feed needs come compiled with the app

Status: accepted (2026-12-30). No DNA hash change, no reset, no new design. Adds to
[0193](./0193-a-new-phones-first-minutes.md) and [0207](./0207-the-page-does-not-wait-for-the-node.md).

## Problem
Holochain runs zomes as machine code, which the device made itself on the first start: 40 to 60 s of work, started
when the node runs (0193). Somebody who signed up sooner than that waited for it: the first feed took 8 to 20 s after
signing up.

## Decision
- **Sixteen of the twenty zomes come compiled**: every network's rules and what the first feed, its rail and
  the feed index call.
  The other four are compiled behind the page as before.
- **Made while the app is built**, on Linux, for each kind of device (`native/ready/make`, `scripts/build-ready.sh`): Linux
  and Windows PCs, Macs with Apple's processors, 64-bit ARM Android, and 64-bit PC Android (the emulator). 32-bit
  ARM compiles for itself as before. An iPhone runs nothing compiled (Apple forbids it) and is unchanged.
- **Inside the program** (`include_bytes!`, `native/src/ready_zomes.rs`): the program is the only place compiled zomes from us are
  read from. No folder is looked at. Whoever could change them could change the program itself, so they are as safe as
  the download: signed on Android, not yet signed for Windows and macOS (0134). What the device
  compiles itself still goes to its own database, as Holochain does it.
- **Loaded instead of asked for**: `ModuleCache` (`vendor/holochain`) looks in the program first. They aren't copied to the
  database, which was 250 MB smaller after one sign-up (469 MB, not 720).
- **Smaller**: without wasmer's table from each machine instruction to its place in the zome, a third of the size, used
  only for the position in a crash report. Each zome is packed against `health`, whose code they mostly share: 16 MB
  for sixteen, against about 85 MB as wasmer writes them, compressed the ordinary way.

- **Seventeen since 2 Jan 2027:** `holding` too. The app's own index (`services/archive/src/round.rs`) reads it in its first
  rounds, which on a slow computer came before the first feed: no page waited, but `first-feed.mjs` failed once.

## When it can't be used
Then the device compiles, as it always did. It never runs code that isn't for it:
- **An older processor.** The code is made for SSE4.2 and POPCNT (PCs since about 2011) or NEON (every 64-bit ARM), not for what the
  build machine has. The app asks the processor first, and wasmer refuses code that needs what is missing.
- **Another version.** A pack carries its target and a sum of the exact versions of wasmer, Cranelift, rkyv and Holochain's
  host, taken from `Cargo.lock` on both sides. Each zome is found by the hash of its source, so an old one is never found.
- **Damage.** Each zome has a checksum. It is against accidents; against somebody changing it on purpose it is no more than the program's own protection.

## Measured
The real Linux app on the live network, three sign-ups each, from "Create account" to the first feed, median (worst): with the
words skipped 28.5 s (41.4) before and 6.7 s (10.2) after, at a person's pace 5.1 s (7.2) and 3.2 s (3.4). Peak memory
2.6 GB and 2.0. The Android download grew from 54 to 70 MB.

## Considered
- **Compile sooner or with all cores:** it already starts when the node runs, and Cranelift uses every core.
- **Cranelift without optimising:** four zomes took 8.6 s instead of 10.7. Not close.
- **All twenty compiled:** 5 MB more for zomes the first feed doesn't call.
- **As wasmer writes them:** about 85 MB more to download.

## Tests
`native/ready` (a pack comes out as it went in; another target, version or damage is refused), `native/ready/make` (its settings
make what Holochain's make; the smaller code runs and still says why it stopped; a processor without
what it needs refuses it), `ready_zomes.rs` (the pack holds this app's zomes), `tests/desktop/first-feed.mjs` (a quick
sign-up in the real app waits for no compiler). In every desktop build the computer compiles the sixteen itself and compares
them byte for byte. `SP_READY=1` refuses to build a download without them.

