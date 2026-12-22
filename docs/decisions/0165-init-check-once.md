# 0165: A cell checks its init once, not on every call

Date: 2026-12-22. Status: accepted. Vendored `holochain` only. No DNA change.

## Context
Project pages on the live seed took 6 s or more even when it was quiet, and whole groups of unrelated calls sometimes froze and came back together after 30.1 s (traced on 22 Dec, 11:37-11:39 pm Melbourne).

The seed log for one of those freezes (11:38:12 pm) has 33 errors: "Another zome function has triggered the `init()` callback, which has been blocking this zome call for longer than 30 seconds."

Holochain 0.7.1 runs `Cell::check_or_run_zome_init` before every zome call that doesn't come from init. It takes the cell's `init_mutex` with a 30 s timeout, builds a source chain workspace and reads the database to see whether init is complete. Nothing remembers the answer, so every call to a cell queues behind that read for as long as the cell runs. All public spaces share one commons cell (ADR 0065), so a person's reads of every public project wait in one line. One slow read stops them all.

The read isn't small either. `SourceChain::query` (`holochain_state` 0.7.1) loads every record on the person's chain in that cell and only then filters for `InitZomesComplete`. So the check gets slower the more someone has written, and all of it happens under the lock.

That a slow wait for a database connection held the lock is inferred: the log shows one of 100 s ending 30 s before the errors. How much of the normal 6 s this explains was not measured before the change.

## Decision
The cell keeps an `init_complete` flag (`vendor/holochain/src/conductor/cell.rs`). It is set only after the source chain says init is complete, or after init has just passed. Once set, calls skip the mutex and the read. Until then nothing changes: the first caller still runs init while the others wait.

This is safe because init never becomes incomplete again: `InitZomesComplete` stays on the chain, and a removed or reinstalled cell gets a new `Cell` with the flag unset.

## Still open
- Two cases have no direct test: a call that returns while `init_mutex` is held, and init running once under concurrent first calls. The vendored crate isn't a workspace member, so our CI can't run its tests.
- Measure project pages on live before and after.
- Find what holds database connections for so long. This change stops one slow read from blocking other calls, but doesn't make the read faster.
- Offer the change upstream, and drop the patch once it is there.
