# 0158: The Donate sheet as approved, and named donors

Status: accepted (owner, 19 Dec 2026: "doesn't match the mockup donate sheet")

## Decision

- The Donate sheet follows the approved mockup "Donate" (3 Dec): "Fund · space" over the fund's
  name, what it is, who keeps it and when it ends; the bar with your gift shown on it ("yours
  would make it …", "… to go"); amounts (three round ones under what's left, and what's left)
  and Other amount; Show my username; Share it as a post; Where your money goes; Donate {amount}.
- The network still holds no money (ADR 0139). Two steps (owner, 19 Dec: "the bank details and
  stuff should be on next"): the first screen is only the mockup, with a line saying what comes
  next ("Card, Apple Pay or Google Pay on the next step" when Stripe is first). Donate then shows
  "Pay {amount} to {body}": the body's payment pages (the first as the main button), its bank
  details and the reference to copy, with Back. A body with one payment page and no bank details
  skips that step: Donate opens the page straight away. On a phone it is a bottom sheet the
  height of what it holds, as drawn, not a full-screen page (owner, 19 Dec).
- Show my username (on by default, signed in): the Stripe reference becomes
  `<fund>_<code>_<your key>` (`domain/payOptions.ts`), and a purchaser's Stripe sync records the
  payment under your username. For other ways to pay the reference reads
  "<fund> · <code> · @<username>". Off, you are "a private donor".
- Share it as a post makes a post with your words and a link to the fund's Donate sheet.
- On a project's Details tab the fund row opens the sheet in place.

No integrity change.

## Amended 21 Dec (owner)

- The bar shows what's raised in the fund's colour and your gift after it in blue, with a key, so
  a gift to an empty fund no longer looks like progress.
- A gift can't be more than is left to raise: a larger typed amount is capped, and the sheet says so.
- The line under the amounts names only the ways this body takes payment ("Pay by card or bank
  transfer on the next step"), never ones it doesn't.
- A feed card's Donate opens the sheet over the feed (`sp:donate`, heard by the root layout's
  DonateHost), not the project page.

## Amended 23 Dec (owner: "you can share separately without a donation", "it should have a confirmation")

- Share was a switch on the first screen, and posted as soon as you tapped Donate, before paying.
  It is now its own button beside Donate: write your words, Post, then "Your post is up" with a
  link to it. Nothing is posted before Post, and no donation is needed.
- The payment step has "I've paid", which ends on a thank-you and offers to share that you gave
  (your words start with the amount only when Show my username is on). The app can't see a
  payment, so it says the gift shows once the holding body confirms it.
