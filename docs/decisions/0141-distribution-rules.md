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
  only) holds the rule, what is shared, how many, how long after the activity starts claims
  close and a lottery is drawn (minutes; the wizard asks for days), and whether rotation breaks
  ties. `sp_distribution::check_terms` (its own crate, so no other
  DNA's hash moves) accepts each rule's settings and only those: first come needs how many;
  a lottery how many, a closing time and a later draw; equal shares a cut-off; open commons
  nothing, and no rotation. Each time is within a year of the start. A plan without a rule stays free text (software is simply
  published).
- **Nothing is shared before it is made (owner, 8 Dec).** The plan is chosen in the
  Distribution Plan phase, but claims open only when the project moves into Activity
  (`phase-5`) citing it, because that is when it is produced and handed out. Nobody knows that
  date when the plan is voted, so its times count from that move: the passed `Outcome` of the
  Phase proposal `{ to: "phase-5", plan: <this plan> }` is the round's start.
- **A claim is a `Claims` link** from the plan proposal to the person, made by themselves:
  entering a draw, joining the queue or signalling for an equal share. Its tag is the start's
  `Outcome` hash. Integrity checks that outcome passed and moved this project into Activity
  with this plan, then accepts the claim only from that start while the rule takes claims (a
  lottery or equal shares until the cut-off; first come any time after the start; open commons
  never) and lets it be withdrawn only while it still does, so nobody can change a draw or the
  shares after they close. Anyone signed in can claim, member or not. The coordinator also
  refuses claims while the project isn't in Activity with this plan.
- **Everyone works out the same outcome.** The governance coordinator's `distribution` view
  runs `sp_distribution::outcome`: first come is the queue in claim order; equal shares gives
  everyone who claimed before the cut-off the same share; a lottery is undecided until its draw
  time, then a Fisher–Yates shuffle seeded from the sorted hashes of every counted claim, so
  every member's app gets the same winners and no one person chooses them.
- **Rotation** puts whoever missed out on the project's previous round (the move into Activity
  before this one) first, keeping each group's own order. It looks back one round (that earlier round's own
  rotation isn't replayed), which keeps the view to two reads of claims.
- **One round per move into Activity.** Readers count only claims tagged with the plan's latest
  start, so a project that goes back and runs its activity again starts a fresh round; one that
  shares on new terms votes a new distribution plan, so each round's rule is decided openly.
- Take part shows the newest approved plan with a rule. Before the activity it says how it
  will be shared and when ("Entries close 7 days after the activity starts"), with no button;
  from the start, the stats, your place or result, the first eight in the queue or draw with
  "missed out last time", and Enter / Withdraw.

## Consequences
- Project integrity change: ships with the launch reset (LAUNCH B6).
- Open commons shows its rule but no lending list yet: borrowing tools goes through assets and
  loans (ADR 0136, 0138); a pantry's "take one" has no record.
- First come shows who is next, not who has collected: hand-overs aren't recorded yet.
- A lottery read before every claim has reached a member's node could show a different draw;
  the draw should leave gossip a margin after entries close (a day later in the wizard's
  placeholder).
