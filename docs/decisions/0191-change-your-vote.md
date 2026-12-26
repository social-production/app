# 0191. A vote can be changed until its decision is made

Date: 2026-12-25. Status: accepted (owner, 24 Dec 2026: "every vote can be changed until its decision is
made"). Replaces "votes are final" in [0033](0033-project-governance-checks.md) and
[0068](0068-channels-and-communities.md); builds on [0040](0040-phase-returns-and-count-challenges.md) and
[0175](0175-one-person-many-devices.md). **Changes the project DNA**, so it ships in the reset with ADR 0184
and 0188.

## Context
Votes were final for a reason (ADR 0033). A validator sees one record at a time and can't know whether a vote
is someone's latest. An Outcome names the votes it rests on, so with changeable votes somebody could name an
old yes of a person who now says no.

There were two more gaps. Only *passed* Outcomes were counted again by readers, so one saying "rejected" on
old votes would have held. And a vote counted from the time written in it, so a changed app could keep a vote
back, show it after the decision, and say it had been there all along.

This is about project, channel and community decisions: plans, phase moves, returns, edits, updates, links,
software, assets, funds, batches and removals. Votes on moderators, reports, bots and holding bodies could
already be changed. So could plan answers and how much a value matters, which aren't decisions.

## Options
| | An Outcome on old votes | A change that arrives late | Cost |
| --- | --- | --- | --- |
| **A.** A changed vote names the old one, and validators refuse an Outcome that names a replaced vote | Refused only if the validator happens to know of the change, so validators would disagree. Not possible: validation must give everyone the same answer | – | – |
| **B.** Every reader counts everyone's latest vote from before the Outcome | Decides nothing for whoever has the newer vote | Counts once it arrives | Rejected decisions are counted again too |
| **C.** An Outcome holds unless someone files a challenge within 48 hours that names the vote it left out | Holds until somebody notices, for good after 48 hours | Needs a second record from somebody | One more kind of record, and a wait |
| **D.** Update or delete the vote record | As B | As B | Validators can't read "the latest" either, and a reset has to move updates in order |

## Decision
**B, with the link of A.**
- **A changed vote is a new vote that names the one it replaces** (`replaces`) and counts the changes so far
  (`change`). Validators check that it is the same person's vote on the same proposal, one change further
  on, and at most 10 (`sp_governance::votes::MAX_CHANGES`).
- **Which vote counts** (`votes::counting`): a person's votes that none of their others replaced, and of those
  the latest; at the same microsecond, the greater hash. Naming comes before time, so a phone whose clock is
  behind can still change a vote made on a computer whose clock is ahead.
- **An Outcome decides only if the votes bear it out:** everyone's latest vote made known before it must give
  the result it claims, passed or rejected. One that doesn't is ignored, as if it weren't there. The
  proposal stays open, and the next vote or any member's app writes a right one. The 48 hours for challenges
  (ADR 0040) start at the first Outcome that holds.
- **A vote counts from when it was made known**, which is the time of its link. That link comes after the vote
  on the same chain, so a vote kept back can't be shown later as an early one.
- **After the decision votes are locked.** The app refuses a change, and readers leave out votes from after the
  Outcome, so what is shown stays as it was counted.
- **Closing skips votes dated in the future** (a clock that is ahead, or a changed app). Before, one such vote
  made every Outcome invalid, so a decision could be blocked for good.
- **Readers ask whether validators took a record.** Holochain's `get` and `get_links` (0.7.1) also hand back
  what validators *refused*, so a forged vote counted for anyone who didn't ask. The scenario `forged_votes`
  found this; it was so before this ADR. Votes and their links, Outcomes, proposals, ratings, values and
  challenges are now read with `migrate_origin::valid_records`. **The rest of the app still reads the old way**
  (below).
- **At most 50 votes a person on a proposal are read**, their earliest. Validators can't stop an app from
  writing many first votes, but nobody fetches more than that.

## The hard cases
| Case | What happens | Test |
| --- | --- | --- |
| Changed at the same moment as the Outcome | Before it (or the same microsecond): counts, and the Outcome may stop holding. After it: locked. Everyone ends with the same result | `changed_votes` |
| A change that reaches others late | Counts from when it was cast. The decision reopens, or turns, if it no longer holds | `late_votes` |
| Two devices of one person at once | The later one counts, on every node; either device can change it | `voting_devices` |
| Yes, no and yes again | The last counts | `changed_votes`, unit tests |
| Changing the deciding vote | The change that settles it makes the decision, and locks that vote too | `changed_votes` |
| Several plans | Each plan's votes stand alone | `changed_votes` |
| Through a network reset | `replaces` follows the moved vote; the time stays the original's | `moving_tests` |
| An Outcome on old votes; a vote kept back; replacing someone else's vote | Ignored; ignored; refused | `forged_votes` |

## What an attacker can still do
- **Say a vote was cast earlier than it was.** Times are written by whoever writes the record. A device that
  has written nothing in the network since a decision can date a vote before it, months later, and so reopen a
  decision that was close. Before this ADR only people who hadn't voted could do that; now voters can too. The
  same device could date an Outcome to a moment when the votes happened to pass. Everybody can see it:
  the decision shows as open again, and closes on everyone's votes as they are. Closing the gap needs
  someone else's word on when a decision was seen, such as members signing old decisions.
  **Nothing that can't be undone may rest on a decision alone** (already so in ADR 0040).
- **Show an old result to someone who is behind.** A node that hasn't received a change yet goes by what it has.
  It corrects itself when the change arrives.
- **Make everyone read up to 50 votes of theirs** on a proposal, in every network they join.

## Found on the way, not solved here
Everything outside decisions still reads with plain `get` and `get_links`: memberships, activities, assets,
chats, profiles, vouches, standing and moderators' records. Only votes were tried with a forged record; the rest
is from reading the code. How much harm it does depends on what each reader checks itself.
Closing it once for everything means leaving refused records
out in our copy of the conductor (`vendor/holochain`, the host functions `get`, `get_links` and
`get_links_details`), which needs no reset. That is its own piece of work: each kind of read has to be tested.

## Consequences
- A decision is made the moment the votes settle it, as before. "Rejected" comes as soon as it can't pass even if
  everyone left says yes, and that locks the no votes too: in a project of three, two no votes end it.
- A decision that applied can stop applying when a late vote arrives. That was already so for a late first vote.
- Reads: a proposal's votes are read once instead of twice, and the caller's own records once a call instead
  of once a proposal. Rejected proposals' votes are read where only the project's state is asked for.
- The app keeps the five seconds of Undo (ADR 0190), for a changed vote too.
