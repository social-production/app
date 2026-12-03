# 0137. A restore that hits a passing error retries instead of stopping

Status: **accepted** (2026-12-03).

## Context
ADR 0128 made logging in wait for the restore for as long as it takes, with no fallback to a new
chain. Holochain 0.7.1's restore orchestrator stops at its first error ("A conductor restart will
retry the restore") and leaves the app in `AwaitingRestore`. On a desktop that also runs the feed
index, SQLite sometimes answers "database is locked" during the restore. The orchestrator then
stopped and the log-in waited forever. The Linux desktop smoke test hung like this on every main
build from 2 Dec 1 pm (Melbourne), even with the seed node up for hours.

## Decision
Patch the vendored `holochain` (`Conductor::spawn_restore_orchestrator` in
`src/conductor/conductor.rs`). After an error, wait 5 s (`RESTORE_RETRY_DELAY`) and run the
orchestrator again while the app is still `AwaitingRestore`. This is the same recovery a conductor
restart performs. It is safe to repeat because `write_restored_chain` is idempotent (upstream tests
replaying it). Signing out uninstalls the app, which ends the retries.

## Consequences
- Log-ins on the desktop and the gateway survive transient database and network errors.
- A permanent error now retries every 5 s (logged as a warning) rather than stopping silently.
  The person sees the same "Bringing your history" screen either way, and Cancel still works.
- Drop the patch when upstream retries in process.
