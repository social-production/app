# 0149: Browser accounts sleep on the seed when nobody has them open

Status: accepted (owner, 15 Dec 2026)

## Context

Phones and desktops run their own Holochain node (ADR 0021, 0143), so they cost the seed
nothing per person. A browser can't run a node, so the seed runs one app per browser account:
its keys, its chain and its cells. That is the seed's only per-person cost: on 15 Dec the live
seed used about 913 MB for 11 apps. The owner wants most people on the apps, with the seed
carrying the few browser accounts until enough desktops carry the network, and no cap on
accounts ("I don't like the idea of a limit").

## Decision

- **An open page says so.** While a browser has the app open it calls `/session/alive` every
  three minutes and whenever the page comes back to the front (`ui/src/lib/holo/awake.ts`).
- **Accounts nobody has open sleep.** Every minute the seed disables the apps of accounts not
  heard from for `SLEEP_AFTER_MINUTES` (10, owner) (`node/sleeping.rs`). Nothing is deleted;
  their records stay on the network, as with a closed phone app.
- **Coming back wakes it.** `alive`, a resume or a sign-in enables the app again in a few
  seconds. A zome call that finds the app asleep wakes it and is tried once more.
- **Accounts with push on sleep too** (launch branch, 15 Dec): senders also send each notice,
  sealed, to the person's push relays (ADR 0150), and the seed's relay wakes the browser through
  Web Push without the account running. Before the launch reset (main), accounts with push on
  stayed awake for up to `PUSH_SLEEP_AFTER_DAYS`; that variable is gone on the launch branch.

`SLEEP_AFTER_MINUTES` is an environment variable, so the owner can change it on Railway.

## Consequences

- Coming back after more than ten minutes away waits a few seconds while the account starts.
- Knowing someone's public signing key only lets you keep their account awake.
