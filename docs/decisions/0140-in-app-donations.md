# 0140: Donating inside the app, straight to a holding body's own account

Status: accepted in part (owner, 8 Dec 2026: "users should be able to fund directly through the app to
people's holding company funds"; then: bodies list their options when they apply and change them on
their page, and Donate shows "either or both depending what they have set up"). Builds on ADR 0139;
changes none of its rules.

## Context
ADR 0139 has Donate open a body's own payment page, or show its bank details, and a purchaser
records each payment by hand. The owner now wants people to fund a fund **from inside the app**,
with the money going straight to the holding body. ADR 0139's limits still hold:

- the network has no payment account: the owner has no Stripe account and wants none;
- money may only ever reach a body that set itself up and was approved;
- there is no real holding body yet.

What "inside the app" can mean without a network account:

- **An embedded card form** (Stripe Elements, Embedded Checkout) needs a server that holds the
  body's secret key to create each payment. That server would be the seed, which means the
  owner's machine would hold every body's keys. That is too close to the platform account ADR 0139
  ruled out.
- **The body's own hosted checkout opened inside the app.** This is a Stripe Payment Link the
  body makes in its own Stripe account, with "customer chooses the amount". It needs no server
  and no secret key in the app. Stripe's checkout can't be framed inside another page, so it opens
  in an in-app window: a Tauri webview window on desktop, a pop-up in the browser. It closes back
  to the fund when paid.
- **A PayPal button rendered in the page** (PayPal's JS SDK with the body's public client id).
  It is truly inline, but it ties bodies to PayPal.

## Proposal (recommended)
1. **A body's `pay` field may hold its Stripe Payment Link.** The field is already free text
   (ADR 0139), so this needs **no reset**. A body sets it at application or with `Change::Pay`.
   The app recognises a `https://buy.stripe.com/…` link; any other link or bank details work as
   today.
2. **Donate › Pay now** (only while the body is approved or in grace):
   - the sheet takes the amount and whether to give your name;
   - it opens the body's link in an in-app window with `client_reference_id` set to the fund and
     a random donation code;
   - the donor pays on the body's own Stripe page (card, Apple Pay, Google Pay, whatever the body
     turned on);
   - back in the app, the fund shows "Paid · waiting for the body to confirm" under that code;
   - the code and the named or private choice are written to the donor's own chain, so the
     purchaser can match them. Private stays sealed for the body as today.
3. **Confirmation stays with the body (ADR 0139):**
   - A purchaser pastes a **read-only restricted key** from the body's Stripe account into their
     desktop app once. It never sits on the seed in readable form, and the network has no copy
     anyone else can read.
   - **Shared, sealed, seedless (owner, 8 Dec):** the app seals the key separately to each of the
     body's current purchasers (the same sealed box as chat invitations) and writes the sealed
     copies to the network. Every full node, desktop or seed, can store and serve them; only a
     purchaser's own device can open one. So any purchaser's desktop can confirm payments, the key
     survives any one device or the seed going away, and a new purchaser gets it when any existing
     one next opens the app. It's a new private-to-purchasers record, so it ships with the launch
     reset.
   - **Built (8 Dec, `claude/launch-dna`):** a `BodyKeys` link in the directory's holding zome,
     from the body or a purchaser change to a purchaser on that list, written by a purchaser on
     it; the tag is `(set_at, sealed key)`. `set_payment_key` seals to every current purchaser,
     `open_payment_key` opens the caller's newest copy, `reshare_payment_key` seals the caller's
     newest copy to purchasers who lack it (the body page calls it quietly on a desktop). The
     key is never shown back; browsers don't get the section.
   - **Polling built (9 Dec, `claude/launch-dna`, no reset):** the Donate link's
     `client_reference_id` is `<fund id>_<code>` (Stripe allows letters, digits, `-`, `_`), so a
     payment names its fund. When a purchaser opens a project's Assets tab in the desktop app,
     `services/stripeSync.ts` opens their copy of the key, asks `native/src/stripe.rs`
     (`stripe_paid`: `GET /v1/checkout/sessions`, `status=complete`, the last 120 days, up to
     1,000) for paid sessions, keeps those naming one of the tab's funds in its currency, and
     records each one not yet recorded with `record_payment` (reference: the session id; donor:
     private, since the body's Stripe account keeps who paid). The key needs one permission,
     Checkout Sessions: Read. Not tried against a real Stripe account yet.
   - A purchaser who stops buying keeps the copy they already opened, so the body should roll the
     key in Stripe then (a read-only key can't move money); the app reseals the new key to the
     remaining purchasers.
   - Their app then lists the link's paid sessions and records each one with `record_payment`,
     with Stripe's id as the reference. The existing rule of one record per reference stops
     doubles.
   - Without a key, or on a browser account, purchasers record by hand as now.
   - The bar moves only on a purchaser's record, never on the donor's word.
4. **Refunds** stay as built: the body refunds in Stripe and a purchaser records it.
5. **No network fee, no network account, no card data in the app.** A body pays Stripe's own fees
   (in Australia about 1.7% + 30c for domestic cards), which come out of what it receives. The
   fund's total should include them, and the Start a fund sheet says so.

## Alternatives
- **PayPal inline button**: allowed as a second kind of `pay` link later, under the same
  confirmation rule.
- **Seed-held keys for embedded card forms**: rejected for now (see Context).
- **Australian PayID / PayTo**: PayTo needs an accredited payment initiator, so it's out of reach.
  PayID stays as bank details to copy.

## Consequences
- UI and desktop only: the Donate sheet, the in-app window (Tauri `WebviewWindow`), and the
  purchaser's key in Settings › Holding body.
- A coordinator call for the donor's pledge record (or a private entry, which would mean a
  reset: decide when building).
- A purchaser's desktop polls Stripe's API from Rust (`native/`), so the key never reaches the
  web page.
- Nothing works on live until a real body is approved and links its account. A body can use
  Stripe's test mode to try it on the local dev network.
- **Decided (owner, 8 Dec):** a body lists any of its ways to be paid (Stripe link, PayPal link,
  another payment page, bank details) when it applies, and its founder or any purchaser changes them
  on its page (the Mine tab's "You buy for" links there). Donate shows each one that is set. They
  travel in the existing `pay` text, one `kind: value` per line (`ui/src/lib/domain/payOptions.ts`),
  so no reset; older single-value text still reads. **Built (#447, 8 Dec).**
- **Built (#449, 8 Dec):** the in-app window (item 2). Donate opens the body's Stripe or PayPal
  page in an app window (`native/src/pay.rs`, which only opens those providers' https pages and
  gives the window no app permissions) or a browser pop-up, with a six-character donation code
  as Stripe's `client_reference_id` and in the bank reference. Still to build: the donor's pledge
  record and the purchaser's automatic confirmation (item 3), which need a real Stripe account
  in test mode to try.
