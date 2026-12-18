# 0139: Donations go to each holding body's own account; the network holds no payment account

Status: accepted (owner, 8 Dec 2026). Changes ADR 0136 (Donations) and the assets plan's phase 6.

## Context
ADR 0136 has donations paid straight into the holding body's bank through a provider the body
links, and the plan's phase 6 named Stripe Connect. Connect needs a platform account that every
body's account hangs under, which would have been the owner's. The owner has no Stripe account,
and payments must only ever link to the people who set up a holding body and whom the network
approved. There is also no holding body yet (the owner has none), so there is no real account to
test against.

## Decision
- **No platform account.** The network, its seed node and its owner never hold, route or see
  money, and the app has no payment account of its own.
- **Each body links its own way to pay**: a payment page on the body's own provider account
  (a Stripe Payment Link, PayPal, a bank's pay page), or its bank details. It is part of the
  body's record, so it is set by the body's founder and changed like the rest of the record, and
  it only shows while the body is approved or in grace. A frozen body's link is hidden, so no one
  pays a body the network stopped trusting.
- **Donate** opens the body's own page (or shows its bank details) with the fund's name as the
  reference. The app never takes card details.
- **The bar counts what a purchaser records.** A purchaser of that body records each payment once
  their account shows it (`assets/record_payment`, one record per provider reference), and refunds
  the same way. Automatic confirmation can come later only from a body's own account (its own
  webhook, signed by the body); it never needs a network-wide account.
- **Until a real body exists** the asset screens stay empty on the live network. Demo assets
  (plan phase 5) are loaded on the local dev network only, never on live, so nothing on live
  pretends to be a real legal body.
- **Amended 18 Dec 2026 (owner):** until the real launch's fresh start, the live test network may
  carry the demo asset set (fake bodies named "Demo …", assets, funds, loans), so the owner can
  try the calendar and links map there. `demo-assets.mjs` runs against a non-local URL only with
  `SP_DEMO_LIVE=1`. The launch reset clears it.

## Consequences
- The body's record gains a `pay` field (a link or bank details), given when it applies. Bodies
  never update, so later changes travel on its purchaser chain (`Change::Pay`, any current
  purchaser); readers take the newest. It is an integrity change to the directory DNA and ships
  with the ADR 0138 loans reset (8 Dec 2026, owner: "no problem with resets"), not the launch
  network. Details show only while the body is approved or in grace; without them Donate tells
  donors to ask the body's purchasers how to pay.
- Purchasers get a "Record a payment" sheet on each fund (and a refund action for what the fund
  owes): this needs no reset and is built now.
- Phase 6 no longer needs the owner's account.
