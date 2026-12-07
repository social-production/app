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

## As built (phase 2, 3 Dec)
- **Directory:** a new `holding_integrity` zome (identity's `lib.rs` was near the size limit):
  `HoldingBody` (founder = author, agreement v1, ISO 3166 jurisdictions) listed from the
  `holding` path; `Purchasers` changes, each recording the list after it and citing the one
  before, so a validator checks one step (`sp_asset::holding::check_change`; two changes citing
  the same one: readers follow the earlier); `BodyMarks` Support/Oppose/Neutral links from the
  body to the voter, never deleted. The application vote is the same marks, read after a
  voting window (phase 3 puts the window in `sp_asset`).
- **Project DNA:** the records live in `project_integrity` rather than a new zome, because their
  rules need membership and proposals (`is_membership`, `Proposal`), which a second integrity
  zome can't read: `Asset` (manager space, holder body, counting, place, photos, source donated /
  bought / moved), `Fund`, `Donation` (written by a purchaser once the provider confirms;
  `Donor::Private` is sealed to the body; a refund cites its donation), `Receipt`, `HandOver`.
  Every decision is a proposal, `ProposalKind::Asset(AssetMotion)`: Request, Fund, Resize,
  Surplus, Receipt, HandOver, Accept, Damage, WriteOff, Manage, Transfer. Two-sided ones are two halves
  like links (ADR 0042): the requester proposes in its own space and mirrors into the manager;
  a person borrowing for themselves proposes straight in the manager. Integrity checks each half
  on its own; readers pair them and pick the first to pass.
- **Not checkable by integrity** (other networks): that a payment's writer is a purchaser, that
  the holder is approved, that a private event's half matches. Readers check them.
- **Refunds (phase 3):** a fund's reader lists `owed`, the refunds its body still owes
  (`sp_asset::refund::owed`): everything left of each donation when the fund failed or was
  rejected; after a lower price only once a Surplus vote chose `refund`, the newest donations
  first. A Surplus that moves the money elsewhere shows as `surplus: "move"`, `surplus_to`.
- **Holding bodies (phase 3):** coordinators ask the caller's directory cell
  (`holding/get_holding`). A fund or asset can't name a body that is listed but not approved; a
  `Transfer` (the manager moves the legal holding) needs an approved body sharing a
  jurisdiction (`sp_asset::transfer`). A body this node can't read yet is not refused (the
  directory may lag), so a client must check it too. Approval is an open-ended network vote
  with a one-week grace period before a body that loses it is frozen, as for moderator seats
  (`sp_asset::approval`, ADR 0136). The `assets` scenario covers both paths: refused while
  pending, then approved by the vote, after which a record and a transfer to it go through.
- **The asset management project (phase 3):** a project like any other, of type
  `asset-management` (an existing subtype, so `sp_core` is unchanged). Once the body is approved
  a purchaser founds it and calls `holding/open_holding_project`, which links the body to its
  listing (`BodyProject`); `get_holding` shows it as `project`, the earliest link by anyone who
  has been a purchaser, so two racing purchasers agree and a removal later doesn't move it. The
  call refuses a non-purchaser, a body not approved, and a second project. The UI founds it
  the way the Network software is founded (phase 4).
- **Feed fund line (phase 3):** the archivist reads each space's `assets/funds` and puts the
  fund under way with the soonest deadline on its card (`fund`: item, raised, total, currency,
  donors, deadline, stage, bar band; `services/archive/src/funds.rs`). Finished funds leave
  the card. The UI type is `FundLine` (`ui/src/lib/domain/funds.ts`); phase 4 draws it.
- **Private spaces (ADR 0138, 4 Dec):** they borrow through a named custodian with one public
  request in the managing project; the manager alone confirms returns; overdue loans are flagged
  (a warning before requesting, a flag lenders see), never blocked; people borrow the same way and
  see their loans on a private My assets page in More; write-off from 30 days overdue by
  vote; private spaces raise funds held by a public body. Replaces the two-sided private half
  and the earlier open question about private funds. Built in phase 4.

## No holding body yet (owner, 4 Dec)
There is no approved holding body at launch: the owner won't have an Australian company ready.
So when someone tries to record an asset or start a fund and no approved body covers their
jurisdiction, the screen says so plainly ("No holding body can hold assets in your area yet")
and offers to start one: the set-up guide for their country, then apply. Nothing is refused
silently, and the rest of the app works without assets.

## Phases
1. `sp_asset` rules + unit tests.
2. Integrity: directory (`holding_integrity`) and project (`project_integrity` records and
   `ProposalKind::Asset`). Merged together with phase 3, so the dev network resets once.
3. Coordinators + scenarios: apply → network vote → AM project created; request → both votes
   → hand-over → return; fund → donations → full → receipt → asset; deadline refund; frozen body
   transfers out; purchaser add/remove/hand-over.
4. UI: left-rail Assets (table pages, phone layout), set-up guide by country (US default; UK,
   Canada, Australia, Germany), holding body page, AM project inventory and funds, project
   Assets tab, request (search or browse a group), fund, hand-over and donate sheets, the feed
   fund line (thin bar under the line) and donation posts. `scripts/ux-map.py` after.
5. Demo seed data showing every state (ADR 0136, Seed data), loaded on the dev network only,
   never on live (ADR 0139).
6. Payments (ADR 0139): no platform account. Purchasers record payments and refunds by hand
   (now); the body's own `pay` link or bank details on its record (with the launch network's
   directory reset); later, optionally, a body's own signed webhook.
