# 0132. The Network page: nodes say what they are, the index sums them

Status: **accepted** (2026-12-02, owner picked mockup B, three tabs:
https://claude.ai/artifact/72vxffqxq7Hf7YcKRgEQur). Part of `docs/plans/LAUNCH.md` §1 and
SEEDLESS D1 (the readiness gauge). No reset.

## Context
People who run the app should see how the network is doing (how many nodes, how much data, how
many copies, whether it shards yet, whether it could run without the seed) and desktops should be
able to choose what they hold and whether they help others find the network. Nothing reported
any of this: heartbeats carried a free note nobody read, and only bootstrap servers and index
nodes were announced (ADR 0094, 0124).

## Decision
- **Each node says what it is, once an hour:** the health zome's `announce_node(note)` links the
  nodes anchor to the author with a JSON note (at most 400 bytes) in the link tag, like
  `announce_server`. The note (`archive::network::NodeNote`) holds `kind` (desktop, seed, phone),
  `storage` (light, slice, everything), `version`, `heldBytes`, `index`, `help` and, for a seed,
  `hosted` (its browser accounts). Missing fields default and unknown ones are ignored, so old
  and new apps read each other.
- `list_nodes` returns each node's newest note from the last 26 hours. A coordinator change only.
- **Who announces:** the seed's archivist (kind seed, its data folder's size, hosted accounts)
  and each desktop's archivist when it runs the index (its storage mode and data folder). A light
  desktop announces from the person's own agent, hourly, once an account is on it (2 Dec,
  `nodes::start_light`); phones will do the same.
- **The index sums them:** `archive::network_round` reads the nodes and the announced servers
  every minute (with the people round) into `archive::NetworkSummary`: nodes by kind, full
  nodes, total data (the largest copy while every full node keeps everything), the fewest copies
  of a public space, sharding (from 30 full nodes, ADR 0037), servers, and the switch-off checks
  (5 desktops, 2 servers, hosted accounts). The gateway answers `GET /index/network`; a desktop
  answers the same route from its own index (`feed_index`), and light devices ask desktops
  (ADR 0124).
- **The page (mockup B):** More › Network, three tabs. *Network* (health, sharding, readiness,
  servers) for everyone; *This device* (what it holds, Storage, "use at most N GB") and *Help*
  (bootstrap and relay) on desktops. A browser account sees where its keys and chats live and a
  Get the app button. Help moves here from Settings.

## Consequences
- The numbers are as honest as the notes: a node could lie about what it holds. They are a gauge,
  not a vote, and nothing decides anything from them.
- "Online" means heard from in the last 26 hours; "online most of the day for weeks" (the
  switch-off rule) needs a history, added later if the gauge proves useful.
- The Storage limit (ADR 0037's "use at most N GB") is shown and saved first; enforcing it by
  shrinking the arc comes with sharding.
