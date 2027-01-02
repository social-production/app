# 0215: News isn't held up by a broken connection or by what is missing

Date: 2027-01-02. Status: accepted; live since 2 Jan, 7:37 pm Melbourne.

## Context
When a connection breaks, Kitsune notes the peer as unresponsive. While the note stands, what that
peer announces is not fetched: the request is dropped without a word and never made again. The note
goes only once the peer has signed a newer card, which a device that stays open does every several
minutes. So both can be connected again after a second, and what the one writes still doesn't reach
the other. The scenario `news_gets_through` notes a computer as gone on the seed: without this
change its next project was not there after four minutes, with it after 0.07 s.

A first chat from a new Linux app reached the other person after 50 to 146 s (four chats timed
against the live site, 2 Jan). The app's log shows the server fetching the invitation within a
second each time, and the other person's inbox still empty long after: the time goes on the server,
between arriving and being judged. Holochain's `sys_validation_workflow` judges what arrived, then
looks on the network for what some of it lacks, waits for the answers, and sleeps another 10 s while
anything is still missing. Nothing that arrives meanwhile is looked at. One lasting gap is enough: a
record whose author closed the app before the one ahead of it was sent. In the scenario
`missing_pieces` an invitation shows after 1 to 2 s, and after 5 to 8 s once the seed holds one
person's half-sent records. How much the live server holds, and so how much of the 146 s this
explains, was not known when this was written. (It explained none: timed again they took as long.
ADR 0217 has the cause.)

## Decision
In the vendored `holochain`:
- What is missing is looked for beside the workflow, one search at a time, and the workflow runs
  again when something was found or after the same 10 s (`look_for_missing_dependencies`). With it
  the invitations of the scenario take 2 to 3 s.

In the vendored `holochain_p2p`:
- Whoever connects, or asks with a ping, is there: the note goes (`src/back_again.rs`). The ping
  comes just before the news (ADR 0182), so the note is gone when the news is announced.
- A peer that answered a ping is asked again after 3 s, not 30 s, and at once after its connection
  broke. Otherwise the news could go out without the ping that clears the note.

## Consequences
- No DNA changes, so no reset. Both sides need the change: the server for what apps write, the apps
  for what the server sends.
- A few more pings: at most one every 3 s for each peer and network while something is written.
