# 0215: News arrives after a broken connection

Date: 2027-01-02. Status: accepted, not live yet.

## Context
When a connection breaks, Kitsune notes the peer as unresponsive. While the note stands, what that
peer announces is not fetched: the request is dropped without a word and never made again. The note
goes only once the peer has signed a newer card, which a device that stays open does every several
minutes. So both can be connected again after a second, and what the one writes still doesn't reach
the other. The scenario `news_gets_through` notes a computer as gone on the seed: without this
change its next project was not there after four minutes, with it after 0.07 s.

The notes were found while looking for why a first chat from a new Linux app reaches the other
person after 1 to 4 minutes. Whether they are the cause there has not been shown yet.

## Decision
In the vendored `holochain_p2p`:
- Whoever connects, or asks with a ping, is there: the note goes (`src/back_again.rs`). The ping
  comes just before the news (ADR 0182), so the note is gone when the news is announced.
- A peer that answered a ping is asked again after 3 s, not 30 s, and at once after its connection
  broke. Otherwise the news could go out without the ping that clears the note.

## Consequences
- No DNA changes, so no reset. Both sides need the change: the server for what apps write, the apps
  for what the server sends.
- A few more pings: at most one every 3 s for each peer and network while something is written.
