# 0158: The Donate sheet as approved, and named donors

Status: accepted (owner, 19 Dec 2026: "doesn't match the mockup donate sheet")

## Decision

- The Donate sheet follows the approved mockup "Donate" (3 Dec): "Fund · space" over the fund's
  name, what it is, who keeps it and when it ends; the bar with your gift shown on it ("yours
  would make it …", "… to go"); amounts (three round ones under what's left, and what's left)
  and Other amount; Show my username; Share it as a post; Where your money goes; Donate {amount}.
- The network still holds no money (ADR 0139): Donate opens the holding body's first payment page
  (Stripe, PayPal or its own page), the others are listed under it, then its bank details and
  the reference to copy. The amount is entered on the body's page; the sheet says so.
- Show my username (on by default, signed in): the Stripe reference becomes
  `<fund>_<code>_<your key>` (`domain/payOptions.ts`), and a purchaser's Stripe sync records the
  payment under your username. For other ways to pay the reference reads
  "<fund> · <code> · @<username>". Off, you are "a private donor".
- Share it as a post makes a post with your words and a link to the fund's Donate sheet.
- On a project's Details tab the fund row opens the sheet in place.

No integrity change.
