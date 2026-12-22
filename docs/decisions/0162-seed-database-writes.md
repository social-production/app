# 0162: The seed queues its nonce writes, and the gateway database uses WAL

Date: 2026-12-22. Status: accepted. Seed node only (vendored `holochain` and the gateway). No DNA change.

> **Amended 2026-12-22 (night, Melbourne): the nonce mutex is taken out as a live test.** `gateway.sqlite` keeps WAL.
> With the mutex live (from 8:06 pm), single nonce writes still took 1-5 s at ordinary times, and up to 148 s during disk freezes from 8:27 to 9:33 pm. The mutex can't speed up a stuck write, and it makes every other zome call wait behind it. We measure the same pages with and without it. If pages are no faster without it, the mutex is not the cause.
> Without the queue, `slow nonce write` carries only `wrote_ms`. It is now a warning: as an info line, `RUST_LOG=info,holochain=warn` on the seed hid it.

## Context
After ADR 0159 a typical signed-in call on the live seed still took about 1.1 s. The owner's PC session read three days of seed-node logs (19–22 Dec) and Railway's metrics:
- **The box is not the limit.** CPU averaged 0.57 of 8 vCPU and peaked at 5.0. Memory peaked at 3.17 of 8 GB. The six restarts were all deploys, with no OOM, panics or slow `init()`.
- **The disk is slow.** A synced 4 KiB write takes 6–10.5 ms on the `/data` volume (a ZFS zvol), against 0.4 ms on the container's own disk.
- **One shared write lock.** 382 of the 482 slow-statement warnings (over 1 s) were `INSERT INTO Nonce` (avg 1.9 s, max 9.3 s) and `DELETE FROM Nonce WHERE expires <= ?` (avg 1.85 s, usually 0 rows). Holochain 0.7.1 (`holochain_data::conductor::witness_nonce`) runs both on the **one conductor database for every zome call, reads included**. Its pool lets `db_max_readers + 1` connections (17 here) race for SQLite's write lock. The losers sleep in SQLite's busy handler (1, 2, 5 … 100 ms steps), so a burst of calls (the UI reads 4 projects × 6 functions at once) queues for seconds. The same contention caused the 9 "database is locked" errors (codes 5 and 517) on admin calls.
- **The gateway's own database** (`gateway.sqlite`) used SQLite's defaults: a rollback journal and full sync. On this volume each `last_seen` write fsyncs several times and blocks readers meanwhile. These single-row writes took 1.1–2.1 s at busy times.

A benchmark of the nonce pattern on SQLite (WAL, synchronous NORMAL, busy timeout 15 s, a burst of 17 concurrent calls) measured p90 761 ms, p99 2.16 s and max 2.7 s through a shared pool. With the writes queued behind one in-process mutex it measured p90 71 ms, p99 0.50 s and max 0.55 s. Also skipping the per-call `DELETE` only trimmed the tail a little, so it isn't worth vendoring `holochain_data`.

## Decision
- **Queue nonce writes** (`vendor/holochain`, `Conductor::witness_nonce_from_calling_agent`): a process-wide `tokio::sync::Mutex` (first come, first served) around the nonce write. The nonce check itself is unchanged, so replay protection still holds.
- **WAL for `gateway.sqlite`** (`services/gateway/src/store.rs`): `journal_mode=WAL`, `synchronous=NORMAL`, a 10 s busy timeout. The fresh-start wipe removes the whole data folder, so the `-wal`/`-shm` files go with it.
- **Not done:**
  - Raising `DB_MAX_READERS`: it would add writers to the same lock.
  - A bigger Railway plan: CPU and memory are mostly idle.
  - Moving the seed nearer Melbourne (about 0.29 s per round trip to `sfo`): the owner decided against it, because this is a global platform, not an Australian one.

## Measured on live, 22 Dec evening
Nonce writes still take 1–5 s each at times, with no other nonce write competing, so the queue did not fix them. Whole-disk write freezes of up to 148 s also ran from 8:27 to 9:33 pm Melbourne; the cause isn't known. So the conductor now logs `slow nonce write` with `waited_ms` (in the queue) and `wrote_ms` (the write itself) when the two pass 200 ms.

The same slow-statement warnings printed `PRAGMA key`, so the database key was in Railway's logs. The gateway drops any log line carrying the key or its salt (`services/gateway/src/log_filter.rs`). Keys logged before that must be treated as seen. A new key is only made when the data folder is cleared, so the launch reset must bump `GENERATION` in `services/gateway/src/wipe.rs` (it already reads `launch`).

## Still open
- Fewer calls is the main lever, because every call is a write. The batched per-person "glance" read (cloud session, after ADR 0161) cuts them most.
- Re-measure on live after the deploy: count the slow-statement warnings per hour and time the guest reads (`get_project`, `list_plans`) against today's 1.1–2.5 s server time.
- Drop the patch once upstream queues these writes itself.
