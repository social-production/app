# 0217. Somebody new on the network holds nobody up

Status: **accepted** (2027-01-02). No DNA hash change, no reset.

## Context
First chats from the Linux app reached the other person after 40-180 s, also after ADR 0215 and 0216.
The queue figures of ADR 0216 showed why on the live server (2 Jan, 11:04 and 11:13 UTC):
`integrate_dht_ops`, which files what was checked, stood still for 115-304 s in all three public
networks, without an error. It stopped in the seconds a test computer signed in, and a waiting chat
arrived in the seconds it went on.

- Filing ends by telling gossip what is new, and gossip's model of the network has one lock.
- Gossip holds that lock while it compares with another computer. It goes through 512 sectors and
  some twenty spans of time. Somebody new has nothing, so nearly all of them differ, and each
  difference is one question to the database: up to ten thousand.
- Each question read every operation held, as ADR 0187 found for a network that is opening. That
  ADR read each span once while opening, and left the rest to an index upstream.

On a copy of the tables ten thousand questions took 84 s with 20,000 operations and 264 s with
60,000, which is the range seen live.

## Decision
- **An index on the location** (`SpChainOpLocation`, `SpWarrantOpLocation`), made when a database is
  opened. It isn't a migration, as a later Holochain would refuse a database with one it doesn't know.
- **The two questions about a sector also name the span it lies in.** SQLite can't use an index for
  the exact condition, which allows for arcs around the end of the circle. The index alone changed
  nothing.

## Consequences
- In the gateway's test (`queues_gossip_tests.rs`, 20,000 operations) the 512 sectors take 0.6 s
  instead of 21 s. Every sector together still gives everything, and arcs around the end agree.
- Phones and computers ask the same questions, and get the index too, on their next start.
- Reading everything at once takes about a third longer. That happens some twenty times while a
  network opens.
- The lock is still there: a comparison holds up filing, now for seconds at most.
- Live (3 Jan): first chats after 4.9-8.0 s, filing held up 8.3 s at most.
