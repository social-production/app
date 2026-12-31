# 0211. The feed is there as soon as the server is

Status: **accepted** (2026-12-31). Gateway, `services/archive` and one number in the UI: no DNA hash change, no reset.
Builds on [0031](./0031-archivist-and-node-index.md) and [0012](./0012-local-index.md).

## Context
The seed held its list of public spaces and people only in memory. Every merge restarts it, and until its first round had
read every space again it answered `index_not_ready`, so the feed, Discover and search stayed under the loading animation. The app asked
again only every 5 s. In the lab (133 spaces) a feed opened as the server came back took 11 to 16 s, against 1.1 s half a minute later.

## Decision
- After a round that changed something the gateway writes both lists to `feed-index.json` in the conductor's data folder (a new file, then a rename).
- At its start it serves them at once. The first round reads everything anew, as before, and replaces them.
- The file carries the hApp's integrity version. After a reset it is ignored: the old lists are another network's. So is one this build can't read.
- Only what the index already answers to anybody is in it. Private spaces are never indexed.
- Log-in asks the people list whether an account exists (ADR 0128). From a kept list the answer is "yes" or "not known yet", never "no":
  somebody may have joined just before the restart.
- An app that meets a server without a list (its very first start) asks every second instead of every five.

## Consequences
- For the length of the first round the feed can show counts, or an item taken down, from up to a minute before the restart.
- A new field of `ProjectCard` that isn't sent to browsers must be added to `KeptCard`; `kept_tests.rs` compares whole cards.
- The Network page's numbers still wait for the first round. The desktop app builds its own index anew at each start; it asks the gateway until then.
