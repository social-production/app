# 0144. What's produced is an asset: each, lent or passed on, and its legal holder

Status: **accepted** (owner, 9 Dec, after the distribution walkthrough). Built on
`claude/launch-dna`; ships with the launch reset. Amends ADR 0142.

## Context
Walking a veggie co-op through the app showed three gaps. The list said everyone "gets one"
while the hand-out desk was asked "how much did they take?". A hand-out session looked like a
place to collect, not a work shift. And the owner pointed out that what a project makes really
belongs to the network: it needs a legal holder like any other asset (ADR 0136), and lasting
things (tools, bikes) should be lent, not given away.

## Decision
- **A hand-out is a work session.** Its roles staff the desk (in a warehouse run as a service,
  every session is someone minding the place). Recipients see a separate pick-up line on the
  session ("Pick-up · Veggie boxes · You're #1 on the list"), which opens the Produced tab.
- **Activities · Produced.** A project whose distribution plan allows any method splits Take part
  into Activities (calendar, sessions, past) and Produced (incoming deliveries, batches, lists).
- **Each.** A batch says how much each person gets (`Batch.each`, 1 up to the amount,
  `sp_distribution::check_batch`). The draw serves `left / each` people; the desk's tick is
  pre-filled with it and only asks when more is up for grabs. Equal shares still split what's
  left.
- **Consumable or durable.** `Batch.durable`: consumables pass to whoever gets them; durables are
  lent. A role holder at a hand-out takes a durable back with a `Returned` link (hand-out
  activity → the tick, tag: their role link), which puts it back in stock; the borrower stays
  ticked off. Overdue dates and write-offs for lent produce wait for a real holding body.
- **Legal holder, per batch.** `Batch.holder` names an approved directory holding body, picked
  when the batch is registered and confirmed by the batch vote. It's optional because no body is
  approved on the launch network yet; batches registered before one exists show "No holding body
  yet". Moving held produce into the Assets tables (ADR 0136) comes with the first body.
- **Anyone may ask.** Asking for an item stays open to anyone, members or not (owner).

## Consequences
- Integrity change (Batch fields, `Returned` link type): a new project DNA hash, carried by the
  launch reset.
- Integrity doesn't check amounts against stock (as in ADR 0141): the app and coordinator do.
