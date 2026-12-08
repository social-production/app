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
- **Ticking off.** Whoever runs the hand-out (any member, citing their own `Members` link in
  the tag) ticks someone off with a `HandedOver` link from the hand-out activity to them, once
  it has started. Integrity checks the activity is a hand-out, the membership and the time. A
  tick takes every claim of theirs made before it off the list; they can join again for the
  next hand-out. A member can undo their own tick.
- **Everyone works out the same hand-out.** The governance view runs `sp_distribution::outcome`
  for the hand-out under way (else the next, else the last) over the list, leaving out those
  ticked off at other hand-outs: first come serves the list in the order people joined (walk-ups
  during the hand-out included); equal shares gives everyone on the list at the start the same
  share; a lottery is undecided until the hand-out starts, then a Fisher–Yates shuffle seeded
  from the sorted hashes of every entry by then and the hand-out's own hash, so every member's
  app gets the same winners and each hand-out draws afresh.
- **Rotation** (lottery) draws first whoever missed out at the hand-out before and is still
  waiting. It looks back one hand-out (that one's own rotation isn't replayed).
- Take part shows the newest approved plan with a rule: how many are on the list, the
  hand-out (next, under way or last), your place or result, the queue or draw with Received /
  Undo for members during the hand-out, and I'd like one / Leave the list.

## Consequences
- Project integrity change: ships with the launch reset (LAUNCH B6).
- Open commons shows its rule but no list: borrowing tools goes through assets and loans (ADR
  0136, 0138); a pantry's "take one" has no record.
- How many a hand-out really has can differ from the plan's number; the ticks are the record
  of who received one.
- A lottery read before every entry has reached a member's node could show a different draw;
  joining shortly before a hand-out starts is the risk, and the draw is only shown from the
  start.
