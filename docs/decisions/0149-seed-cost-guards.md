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
- **Until push relays land (ADR 0150), accounts with push on stay awake** (until `PUSH_SLEEP_AFTER_DAYS`, 30, without an
  open page): a notification is a nudge sent straight to the person's node, and a sleeping
  node can't hear it. The fix, a forwarding address so nudges for a sleeping account reach the
  seed's always-on node, needs a network rules change and goes with the launch reset.

Both numbers are environment variables, so the owner can change them on Railway.

## Consequences

- Coming back after more than ten minutes away waits a few seconds while the account starts.
- Knowing someone's public signing key only lets you keep their account awake.
