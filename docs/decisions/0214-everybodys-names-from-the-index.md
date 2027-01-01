# 0214. Everybody's names come from a node's index

Status: **accepted** (2027-01-02).

## Context
On the owner's computer a new chat took about 30 s to open. Timed step by step in the published Linux app on a
GitHub computer (`tests/desktop/new-chat.mjs`), with 204 people in the directory:

- New message's list: **15.4 s** the first time, 4.3 s the second. The app read every person from the directory.
- The empty chat with one person: **2 to 19 s**, because it read everybody again for that one name.
- Sending the first message: 1.6 to 3 s. Until the other person's open list showed it: 5 to 57 s.

## Decision
- `GET /index/people?all=true` answers with everybody's name, from the list a node keeps anyway for search. An app asks its own
  index, then a gateway; `503 people_not_ready` while it is still being read. The old way is the fallback.
- Opening a chat reads only that person.
- Between the full rounds (a minute), every round (15 s) reads only who has joined since. A newcomer no longer waits for a round over
  everybody to end. New message looks again every 5 s while nobody matches the name.
- A notice of a message refreshes the open Messages list at once and again after 2.5 s, rather than at its next look (8 s).

## Consequences
- Somebody who joined seconds ago can be missing from the list for up to about 15 s (30 on a desktop's own index).
- **Still open:** in the first minute after an app starts, its invitation to a chat can reach the seed about 40 s late (one of three
  tries). Shorter waits between looks at the bootstrap server were measured and changed nothing, so they were not taken over.
