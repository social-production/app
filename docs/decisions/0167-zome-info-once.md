# 0167. A zome's description of itself is worked out once, and reads go to the host in batches

Status: accepted (23 Dec 2026). No DNA hash change, no reset.

## Problem
Pages on live took 7–14 s. A signed-out project page took over 3 s with nothing else running,
and `list_plans` was most of it. It was slow on an idle machine with a fast disk too, so the
seed's disk was not the main cause.

Timed inside one `active_among` call (debug build, idle machine): database reads 12 ms of 137 ms.

| Host call | Time each |
|---|---|
| `zome_info` | 13 ms |
| turning a `LinkTypes` into a link filter (calls `zome_info`) | 13 ms |
| `agent_info`, `dna_info`, `sys_time`, hashing a path | about 0.1 ms or less |

Holochain answers `zome_info` by running the DNA's `entry_defs` callback in new wasm instances,
every time. The HDK asks for it in each link type and entry type conversion, in coordinators and
in validation, so one page did it dozens of times. It fits what the seed showed under load:
540,000 page faults a second and half its CPU time in the kernel.

Separately, `migrate_origin::get_links` read each link's action, and the action before it, one at
a time; the governance zome did the same for each vote, outcome and rating; and every proposal in
a list asked the directory about the same voters again.

## Decision
1. **Vendored `holochain`:** a `Ribosome` keeps each zome's `ZomeInfo` once worked out, shared by
   its clones. The answer depends only on the DNA definition. `update_dna_def`, the one place that
   changes it, starts a **new** map rather than clearing the old one, so a call still running on
   the old DNA can't fill the new one's. Errors aren't kept.
2. **`migrate_origin`:** `get_links`, `get_links_many` and `records` fetch in one host call (the
   host runs ten at a time), and each possible proof is looked up once per zome call.
3. **Governance and identity:** votes, outcomes and ratings are read in batches; a list shares one
   `Standing`; `standing_histories` and `active_among` read everyone's deactivation and bot marks
   in one host call and look further only at people who have one.

## Measured
The 68 reads behind the feed and 11 pages, signed out, on a local seed (debug build), before and
after. **All 68 answers were byte-identical.**

| Read | Calls | Before | Batching | Batching and `zome_info` |
|---|---|---|---|---|
| `list_plans` | 4 | 3886 ms | 2761 ms | 875 ms |
| `get_project` | 7 | 2528 ms | 2874 ms | 998 ms |
| `list_proposals` | 7 | 1268 ms | 1202 ms | 580 ms |
| `get_standing` | 5 | 496 ms | 518 ms | 189 ms |

On live (release build, shared machine), signed out: a project page's title went from 5.4–7.0 s to 2.3–3.9 s, and `list_plans` from 0.9–4.8 s to 0.2–1.8 s (STATUS.md, 23 Dec).

## Not done
**Reusing wasm instances between calls.** It would save more, but zomes keep per-call state in
`thread_local`s (`space_scope`'s current space, and the proofs above). A reused instance could
answer a call about one space with another's. Being slow is better than that.

## Tests
`tests/scenarios/tests/zome_info.rs` updates a running cell's coordinators, changing one zome's
code and adding a zome, and checks both the new answers and a copy from before the update. It
fails if the map isn't replaced.
