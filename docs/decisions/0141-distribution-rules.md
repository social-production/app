# 0141. Distribution rules: a rule in the Distribution plan, claims as links, the same draw everywhere

Status: **accepted** (owner, 2 Dec: the rules and the mockup
https://claude.ai/artifact/BrhGTeMNNDexmZVQLzaHLB). Built on `claude/launch-dna` (8 Dec);
ships with the launch reset. See `docs/plans/LAUNCH.md` §6.

## Context
A project's Distribution phase decides how what it makes reaches people. Until now a
distribution plan was free text. The owner chose five rules (2 Dec): first come, lottery,
equal shares, open commons, and rotation as a tie-breaker. Not offered: anything priced or
weighted by hours worked. Still to discuss: by need, and standing orders.

## Decision
- **The rule is part of the plan members vote on.** `Plan.distribution` (distribution plans
  only) holds the rule, what is shared, how many each hand-out has, and whether rotation breaks
  a lottery's ties. `sp_distribution::check_terms` (its own crate, so no other DNA's hash
  moves) accepts each rule's settings and only those: first come and a lottery need how many;
  equal shares may say it; open commons has no count and no rotation. A plan without a rule
  stays free text (software is simply published).
- **Agreed in the plan, done at hand-outs (owner, 9 Dec).** Production can take several
  activities, so moving into Activity is not when things are given out. A **hand-out** is an
  activity planned on a stage of the distribution plan (`plan_stage` `distribution:<n>`, as
  the activity wizard already offers). Each hand-out serves the list by the rule.
- **A standing interest list.** "I'd like one" is a `Claims` link from the plan proposal to
  the person, made by themselves, at any time once members have approved the plan (the
  coordinator checks approval; integrity checks the rule keeps a list, so not open commons).
  It stays until they receive one or leave; leaving asks first in the app, and joining again
  goes to the back.
- **Ticking off (owner, 9 Dec).** Only two people may tick someone off: someone who took a
  role at that hand-out (they cite their own `Assignments` link on the activity in the tag), or
  the receiver themselves (no citation). A tick is a `HandedOver` link from the hand-out
  activity to the receiver, made once it has started; its tag starts with how much they took
  (`sp_distribution::tick_tag`). Integrity checks the activity is a hand-out, the time, the
  amount (1 to 100 000) and, for someone else, that the cited role is theirs on this activity.
  A standing tick takes every claim of theirs made before it off the list; they can join again
  for the next hand-out. Anyone can undo their own tick.
- **Disputes.** The other side can say a tick didn't happen with a `Disputed` link from the
  activity to the tick: the receiver disputes a role holder's tick of them, a role holder
  disputes a receiver's own tick (citing their role). A disputed tick doesn't count, so the
  receiver stays on the list; the role holder can't tick them again over it, but the receiver
  can tick themselves. Withdrawing a dispute deletes its link. Settling who's right is left to
  people (and moderation), not the app.
- **Amounts and walk-ups (owner, 9 Dec).** Each tick says how much was taken (one by default;
  an equal share for equal shares). The view shows what's **left** of the hand-out's quantity
  and what's **spare**: left, less a share kept for each person still owed one. A role holder
  can give up to what's left; a receiver can take their share plus what's spare, or only what's
  spare if they aren't owed one. A lottery and equal shares fix who's owed at the start; anyone
  who joins later is a **walk-up**, listed after them, who gets what's spare.
- **Everyone works out the same hand-out.** The governance view runs `sp_distribution::outcome`
  for the hand-out under way (else the next, else the last) over the list, leaving out those
  ticked off at other hand-outs: first come serves the list in the order people joined (walk-ups
  during the hand-out included, as part of the queue); equal shares gives everyone on the list at the start the same
  share; a lottery is undecided until the hand-out starts, then a Fisher–Yates shuffle seeded
  from the sorted hashes of every entry by then and the hand-out's own hash, so every member's
  app gets the same winners and each hand-out draws afresh.
- **Rotation** (lottery) draws first whoever missed out at the hand-out before and is still
  waiting. It looks back one hand-out (that one's own rotation isn't replayed).
- The Activity phase shows the newest approved plan with a rule under its calendar (owner, 9
  Dec): how many are on the list and what's left, the hand-out (next, under way or last), your
  place or result with "I received one", the queue or draw with Received / Undo / Dispute, a
  "how much" prompt when amounts matter, and I'd like one / Leave the list.

## Consequences
- Project integrity change: ships with the launch reset (LAUNCH B6).
- Open commons shows its rule but no list: borrowing tools goes through assets and loans (ADR
  0136, 0138); a pantry's "take one" has no record.
- How many a hand-out really has can differ from the plan's number; the ticks are the record
  of who received what. A role holder can't over-give past what's left in the app, but
  integrity doesn't check quantities (it can't see the others' ticks consistently).
- Anyone who takes a role at a hand-out can tick others off, so who gets a role there is the
  trust boundary; a receiver who disagrees disputes it in the open.
- A lottery read before every entry has reached a member's node could show a different draw;
  joining shortly before a hand-out starts is the risk, and the draw is only shown from the
  start.
