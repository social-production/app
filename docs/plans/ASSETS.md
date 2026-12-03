# Assets: build plan (ADR 0136)

Mockups (approved 3 Dec): https://claude.ai/artifact/CYDs5cb9U3s2Fi1QLHvQoD. Built on the dev
network now (resets are fine until launch) and shipped with the launch reset. Each phase ends green.

## Where the data lives
- **Directory DNA** (network-wide, like Platform votes): `HoldingBody` (legal name, form,
  jurisdictions, registration, constitution file, agreement version signed, founder),
  `Purchaser` add/remove links (founder removes, any purchaser adds, founder hands over), the
  body's Support/Oppose and its application vote (reuse `sp_board`/Platform tallies).
- **Project DNA commons**: an asset management project is a project of kind `assets` (proposal,
  plans, phases as usual; a body's approval creates one in Activity). A new `assets` integrity
  zome holds `Asset` (kind tool/material/space/digital, count or quantity+unit, legal holder,
  manager, photos), `AssetRequest` (lend/use up, dates, quantity, requester space or user),
  `HandOver` (sent/received with photo), `Fund` (item, price link, price, lend/use up, manager,
  holder, deadline), `Donation` (amount, shown username or a name encrypted to the body),
  `Receipt` (amount, file, purchaser) and `WriteOff`. Votes use `sp_governance` quorums on both
  sides. Pure rules in a new `sp_asset` crate (fund stages, refund on deadline, price change,
  competing requests: first to pass wins, bar colour bands), not `sp_core`.
- **Index** (`services/archive`): fund summaries on feed cards (item, raised, total, deadline,
  stage) and the Assets tables (assets, groups, bodies, funds) with search, filters and pages.

## Phases
1. `sp_asset` rules + unit tests.
2. Integrity: directory (holding bodies, purchasers) and project (`assets` zome); reset dev.
3. Coordinators + scenarios: apply → network vote → AM project created; request → both votes
   → hand-over → return; fund → donations → full → receipt → asset; deadline refund; frozen body
   transfers out; purchaser add/remove/hand-over.
4. UI: left-rail Assets (table pages, phone layout), set-up guide by country (US default; UK,
   Canada, Australia, Germany), holding body page, AM project inventory and funds, project
   Assets tab, request (search or browse a group), fund, hand-over and donate sheets, the feed
   fund line (thin bar under the line) and donation posts. `scripts/ux-map.py` after.
5. Demo seed data showing every state (ADR 0136, Seed data), loaded on the dev network.
6. Payments: a holding body links Stripe Connect; the seed relays its signed webhook so the bar
   fills by itself. Needs a Stripe account; until then purchasers tick donations off by hand.
