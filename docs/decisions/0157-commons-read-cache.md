# 0157: The commons reads through a short cache on the seed

Status: accepted (owner, 19 Dec 2026: "takes ages to load")

## Context

A project's fund row, its Commons tab and the commons page read holding bodies and each asset
management project's inventory, funds and requests. Each read gathers many records: on the live
seed, `funds` took 6 s, `inventory` 3 s and `requests` 25 s, every time, for every reader.

## Decision

- The gateway keeps guest reads of the `assets` and `holding` zomes (ADR 0156's allowlist) in
  memory (`node/read_cache.rs`): fresh for 20 s; after that, for up to 6 hours, the kept answer is
  served at once while one refresh runs behind it. At most 2,000 answers are kept.
- The app reads public spaces' inventory, funds and requests, and single holding bodies, through
  that cache first, signed in or not (`services/assets.ts` `read`, `holding.ts`
  `getHoldingBody`/`listHoldingBodiesFast`), falling back to your own cell. The holding bodies tab
  still reads your own cell, because it shows your support or opposition.
- Signed in, a project's Commons tab shows the cached answer, then reads your own cell and
  replaces it, so a request or payment you just made shows; a reload after an action reads your
  own cell only.

## Consequences

The first read after the seed restarts (or after 6 quiet hours) is still slow; after that it
answers at once. What a reader sees can be a refresh behind (seconds to minutes). No integrity
change.
