# 0142. Produced batches: the plan names methods, members register what was made

Status: **accepted** (owner, 9 Dec: mockup https://claude.ai/artifact/PiqPLUvdbgAaMU2iz7i2Jq,
v4). Built on `claude/launch-dna`; ships with the launch reset. Amends ADR 0141 (the rules and
the draw stay; the plan no longer carries an item or an amount).

## Context
ADR 0141 put the item and the amount in the Distribution plan. The owner pointed out that what a
project makes is only known during the Activity phase: someone has to say when, and how much, was
produced. Much of it also goes to other projects (warehouses), not straight to people.

## Decision
- **The plan names methods only.** A Distribution plan ticks every method the project may use:
  first come, lottery (with rotation), equal shares, open commons, deliver to other projects.
  `sp_distribution::check_methods` checks the list.
- **Batches.** Any member registers "Produced for distribution" from the Activity + menu: a
  photo, what it is, amount and unit, an optional use-by date, and one of the plan's methods
  (`ProposalKind::Batch`). Members confirm it with the usual vote. Each batch is its own item,
  named with its date ("Veggie boxes · 14 Dec"), with its own list and its own draw; batches of
  the same thing are never merged (owner).
- **Lists and hand-outs** work as in ADR 0141, keyed by batch: `Claims` batch → agent, ticks carry
  the batch in their tag. A hand-out serves every batch in stock when it starts.
- **Use-by.** Past its date, a batch is flagged until a member marks it "Still good" or "Gone off"
  (`UseBy` link, the latest counts). Nothing is dropped automatically.
- **Delivery.** A batch with the deliver method names the receiving project (voted with the
  batch) and gets there by a drop-off activity or a delivery service. A mirror (`from` set, no
  method, filed without a vote) shows as Incoming in the receiving project. A member there taps
  "It arrived" and picks a method from their own plan, which opens a vote
  (`ProposalKind::Arrival`, owner 9 Dec: arrival is voted); once it passes, the delivery is in
  stock there. Until then both projects show "On the way"; nothing expires (owner: members
  chase it up).
- **Missing out carries over (owner, 9 Dec).** Registering a batch, a member picks "More
  Veggie boxes · 8 Dec" (an earlier batch in stock whose method keeps a list) or "Something
  new"; the form says the people still waiting will move over (`Batch.follows`). When the
  earlier batch runs out or is marked gone off with people still on its list, they are on the
  new batch's list (`carry.rs`), keeping when they joined, so a first come queue serves them
  first. Only the first batch in stock that follows a batch takes its list on, and only what
  stood when a hand-out started counts, so a draw never changes once made. Leaving a list also
  leaves the earlier lists that moved you onto it.

## Consequences
- Project reset (integrity change), on the launch branch.
- Quantities are only checked in the app and coordinator, as in ADR 0141.
- A batch the sender's members reject still shows as Incoming at the receiver; the receiver can
  leave it. To tidy later.
- Cross-project delivery has no scenario yet; the single-project flow does
  (`tests/scenarios/tests/distribution.rs`).
- People move only along batches someone linked when registering; names are never matched.
