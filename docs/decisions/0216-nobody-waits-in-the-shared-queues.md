# 0216: Nobody's news waits in a queue that everybody shares

Date: 2027-01-02. Status: accepted, not live yet.

## Context
With ADR 0215 live, four first chats from the Linux app still took 52, 84, 168 and 180 s. Each time
the server had fetched all 36 records within a second. Two computers that began at different moments
got theirs at nearly the same time of day, in every pair of runs (8:41:50 and 8:42:03, 8:44:56 and
8:44:59 UTC): something on the server holds everybody up and then lets go. Everybody in a network
shares three queues there: the first check, the second check, and the one that files what passed.

Reading them showed two faults. Which of them, if either, costs the live minutes is **not known**:
the server's log can't be read from a cloud session.

1. The second check waits for the network. A record of a delete passes the first check without what
   it deletes, and the second one then asks the network for it, in its one loop, up to a minute each
   time and again every round. Scenario `missing_pieces` (a phone's news while three such records
   wait, beside two computers that were just closed): 21.8 s for an invitation that takes 1 s. On the
   live network nobody but the server is listed as keeping everything, so there the question fails
   at once; it will cost minutes once members' computers come and go.
2. Filing fails when the database is busy. The transaction reads first and takes its turn to write
   later; SQLite refuses it (517, "database is locked") when anybody wrote in between, and the whole
   round is lost. The Linux app's log has ten such failures in a row, one a second. The server's
   accounts all write to the same database.

## Decision
In the vendored crates:
- What an op needs and isn't here is looked for beside the second check, 20 things at a time
  (`app_validation_workflow/beside.rs`). That workflow no longer sleeps between rounds either.
- A write transaction takes its turn when it begins (`BEGIN IMMEDIATE` in `holochain_data`), and
  waits for it up to the 15 s that were already set. Test:
  `who_reads_before_it_writes_is_not_turned_away` in the gateway.

`/readyz` lists under `cells.queues`, for the three public networks, how many rounds each shared
queue ran, how many failed and how many in a row, the longest, how long the one now has run, and
what still waits. Private networks are left out: that a chat exists is nobody's business.

## Consequences
- No DNA changes, so no reset.
- If first chats are still slow, the figures say which queue it is, or that it is none of them.
