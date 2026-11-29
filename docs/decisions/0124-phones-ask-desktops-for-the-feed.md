# 0124. Phones get the feed from desktops over Holochain (SEEDLESS B3)

Status: **accepted** (2026-11-29, owner's PC session; option (a) chosen by the owner on 19 Nov).
Amends [0037](./0037-sharding-policy.md) ("Phones"). Builds on
[0123](./0123-desktop-runs-the-feed-index.md) (the desktop's index), 0094 (announcing in the
directory) and 0108 (notices, the same remote-signal pattern). Plan:
[`docs/plans/SEEDLESS.md`](../plans/SEEDLESS.md) B3.

## Context
ADR 0037 made phones light: they hold no one else's data, and "search and the feed come from
that node" (a desktop, a community node or a gateway). Since B2 a desktop builds the feed index
from its own copy of the commons, but only for itself; a phone still asks a gateway. The owner
chose (a) on 19 Nov: a phone asks a full node over Holochain.

## Decision
- **The route is a pair of remote signals in the directory network**, which every account is
  in. Not `call_remote`: the index lives in the desktop's native process, not in WASM, so a zome
  function cannot answer from it. The ask reaches the desktop's native process as a signal, and
  it answers with a second signal.
- **A new directory coordinator zome, `index_relay`**, with no integrity of its own (as
  `notices`): coordinator zomes are not part of the DNA hash, so no reset (checked with
  `hc dna hash` against main). `recv_remote_signal` is one per zome and `notices` has its own.
  - `enable_relay()`: an unrestricted grant for `recv_remote_signal` only, written once (as
    `enable_notices`).
  - `ask { to, id, route, query }`: one of the six index routes, the query at most 4 KB.
  - `answer { to, id, status, body }`: the JSON answer, at most 512 KB (a feed page of 50 cards
    is about 100 KB; kitsune2's frames allow 100 MB).
  - `recv_remote_signal` checks the shape and sizes and re-emits it with the sender's key from
    the call's provenance, so an answer cannot claim another sender.
- **Finding desktops** is an announcement, as for bootstrap servers (ADR 0094): the health
  coordinator gets `announce_index()` (a link from the `index_nodes` path to the announcer, no
  entry; the health integrity already accepts any heartbeat link) and `list_index_nodes()` (the
  announcements of the last two days, newest first, one per agent).
- **Desktops answer** (`native/src/relay.rs`): a desktop running the index (B2) enables the
  relay on its archivist and announces it on start and once a day, listens to the archivist
  app's signals, and answers each ask with `archive::api::answer`. At most 60 asks a minute from
  one asker; more get 429. Only the archivist answers: the person's own key is never announced.
- **Phones ask** (`feed_index` on a light device with an account, through the person's own
  directory cell): up to three announced desktops at once, newest first, and the first answer
  wins; with no answer in 4 s the command refuses with 503, and `holo/feed.ts` falls back to the
  gateways as it already does. A signed-out phone has no cell to ask from, so it uses the
  gateways.
- **The pure parts** (checking an ask, the per-asker limit, building the answer) live in
  `services/archive` (`archive::relay`), so the desktop and the scenario run the same code.

## Amends ADR 0037
"Phones" now reads: phones are light; the feed and search come first from desktops that run the
index, found in the directory and asked over Holochain, then from a gateway.

## Consequences
- No DNA change and no network reset. The gateway swaps the new coordinators into hosted cells
  (`release.rs`). A desktop installed before this keeps its old coordinators until it is set up
  again (updating installed apps is SEEDLESS C), so it neither answers nor asks until then.
- The desktop learns what an asker looked for and their key, as a gateway does today.
- An answer is a peer's word, as a gateway's is: a bad desktop could hide or invent feed cards,
  but not records, which the phone reads from the network when it opens one. Asking two and
  comparing can come later.
- Proof: `tests/scenarios/tests/index_relay.rs`: a "desktop" conductor builds the index over
  its own conductor and answers, and a second conductor finds it in `list_index_nodes`, asks it
  and gets the feed (and a region refusal), with no gateway anywhere. The archivist now writes
  its grant and announcements, so ADR 0123's "never writes" reads "writes no content".
