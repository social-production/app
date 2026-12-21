# 0136. Asset holding: holding bodies, asset management projects, receipted funds

Status: **accepted** (2026-12-03, owner approved the mockups: https://claude.ai/artifact/CYDs5cb9U3s2Fi1QLHvQoD; feed fund line = thin bar under the line). Build plan, and how the records were built: `docs/plans/ASSETS.md`.
Replaces the open item in `docs/plans/LAUNCH.md` §6a. Asset management was left out of web
parity (ADR 0095, PARITY.md); this is its own design, not a port of web's `platform/assets`.

## Context
Projects can't hold money or means of production, so nothing can be funded and distribution is
limited to digital work and what volunteers bring (LAUNCH §6). The app itself can't own a bank
account or a title, nothing made may be sold, and there are no slush funds.

## Decision
**What is an asset.** Anything except money: tools and equipment, space (land, workshops),
materials, vehicles, digital things. Tools are counted one by one; seeds, food and materials by
quantity and unit. A space is booked for dates rather than moved.

**Holding bodies (legal holders).** Members form non-profits or companies that legally hold
assets in their jurisdiction(s). A body applies on a new **Assets** tab next to Platform and
Moderators, submitting legal name, legal form, jurisdiction(s), registration number, and
signing the network's **standard holding agreement** (one built-in text everyone signs, so all
bodies are bound alike): assets are never sold, their use is decided by the network's votes, and
on losing support they are handed to another approved body in the same jurisdiction. The whole
network votes on the application (Platform-style). The vote never closes: members can change
their Support/Oppose at any time, and the body is approved whenever it meets the network's
quorum with 66% support. Like a moderator seat, a body that stops meeting it (support drops, or
the weekly-active count rises and with it the quorum) gets a **one-week grace period** in which it
still works and can win support back; after that it is **frozen**: its assets stay listed and
tracked, but it can't be picked for new funds or receive assets, and its assets may only be
transferred out to another approved body. A frozen body is approved again as soon as it meets
the vote again (owner, 2026-12-03: no week-long application window and no final refusal;
`sp_asset::approval` replays the marks, checking at each mark and each week boundary). Refusing is a breach of the agreement and a legal matter for the members.
The long-term aim is one global holding body; until then, several bodies in different countries.

**Asset management projects.** A project type like any other: anyone can join or leave, members
vote. Every asset is tied to one asset management project (its manager) and one holding body
(its legal holder, shown on the asset). Approving a holding body creates its asset management
project automatically, with a pre-set proposal and plans, landing in Activity. Others can start
one the usual way (proposal questions tailored to asset holding); management of assets can be
given to such groups while the legal holder stays the body.

**Requests (use what exists first).** The goal is never to buy what the network already has.
A request names the asset, the dates and whether it is a **lend** (comes back by a fixed return
date) or **used up**. The requesting project's members and the managing project's members both
approve. A longer loan is a new request both sides approve. Two requests for the same thing are
both shown as competing votes; the first to reach the threshold wins. A project can only request
from a body whose jurisdiction covers the project's location.
Who can request: projects of every type, public and private events, and users, all on the same
terms (a private event can use up food and drink like anyone else; anything built on network
land stays the network's).

**Hand-overs.** Any member on each side signs "sent" / "received" (with a photo), and then a
quorum vote on each side confirms it happened. Moving between places is either a fund or a
request to a delivery service. Return after use goes back to the managing project. (Built
2026-12-08 on the launch branch: a request records `getting`, `Collect`, `Delivery` or `Fund`;
"Fund it" opens Start a fund for the delivery, and a delivery is a service request once it
passes.) When a
project ends, its borrowed assets return there.

**Damage and loss.** Recorded, and voted on by both sides; nothing else happens to the project
or person. Marking an asset broken or used up also takes a vote. Nothing is ever sold, scrap
included.

**Donated goods.** A user offers an item to an asset management project; a member physically
receives it and posts a photo, and members vote it is true before it enters the records. No value
is recorded. Bringing your own drill to a build needs no record.

**Funds (quote first, exact cost).** When nothing suitable exists, a project in Activity starts a
fund on its Assets tab: the item(s), a link to the price, lend or used up, the managing project
and holding body, and a deadline. Both projects' members approve it. Donations go to the
holding body's bank account and the fund shows a progress bar to the exact total, then
"Waiting for purchase"; the holding body buys, posts the receipt, and members approve it, and
the asset is created. If the price rises the body shows proof and members vote to enlarge the
fund; if it falls, members vote to refund the last donors or move the difference to another fund.
A fund that misses its deadline refunds everyone. Running costs (storage, insurance, fees,
repairs, shipping) are funds the asset management project raises against receipts in the same way.
Donors choose whether their username shows; the donation is always tied to them for refunds.

**Visibility.** Every asset, its legal holder, manager, location, current user and history, and
every fund and receipt, are public. A managing project's storage location is exact; an asset with
a user shows only a general area and their username.

**Liability.** Each body insures assets as its jurisdiction and the asset type require, paid by
funds; borrowers accept a waiver in the app when a lend is approved.

**Pages.**
- Platform › **Assets** tab: holding bodies (pending and approved, Support/Oppose, Apply),
  asset management projects, and a search of every asset by type, area and availability.
- A holding body's page: its details, agreement, jurisdictions, assets and their managers.
- Project detail › **Assets** tab (funds and assets in one tab): assets in use, requests, funds.
  Requesting and starting funds only in Activity; the tab still shows for a project that holds
  assets after moving back a phase. An asset management project's Assets tab is its inventory.

## Settled 3 Dec
- **Agreement:** one built-in text, `docs/legal/HOLDING_AGREEMENT.md` (draft v1). The body signs it
  in the app and copies its clauses into its constitution; a lawyer per country checks it.
- **Private donors:** their username is encrypted so only the holding body can read it (for
  refunds); everyone else sees "a private donor" and the amount.
- **Donations:** made in the app, paid straight into the holding body's bank through a payment
  provider the body links (e.g. Stripe), which confirms each payment; the bar counts only
  confirmed money. Without a provider, the body ticks each donation off. ADR 0139: no platform
  account; each body links its own way to pay, and purchasers record payments.
- **Deadline:** the person starting a fund picks it, and it is part of what members vote on.
- **Personal borrowing:** only the managing project votes (assumed; there is no second project).
- **When:** built now on the dev network (resets are fine until launch) and shipped with the
  launch reset.
- **Pages:** Assets sits in the left rail with Platform, Moderators and Network, with its own
  icon; adding a holding body starts a guide. Mockup: https://claude.ai/artifact/CYDs5cb9U3s2Fi1QLHvQoD

- **Purchasers:** only some people can spend from a holding body's bank account: its founder,
  and whoever an existing purchaser adds. Their usernames are public on the body's page, they are
  notified when a fund is full and must buy, and the receipt names who bought. Only the founder
  removes purchasers, and can hand the founder role to another purchaser. Democratic control
  stays with the network's approval of the body (Support/Oppose), not a vote per purchaser.
- **Guide by country:** the setup guide opens on the viewer's country, or the United States
  where there's no guide yet; first guides: US, UK, Canada, Australia, Germany.
- **Fund bars** are coloured by how close they are: red-orange under a third, amber to two thirds,
  lime below full, green when funded (with the figure beside it, not colour alone).

- **Donating from everywhere:** every fund row (project, asset management project, holding
  body, the Funds tab) and every feed card whose item has an open fund shows its bar and a Donate
  button. The donate sheet offers set amounts (including "the rest"), shows the bar with your
  share, a "show my username" switch and a "share it as a post" switch with a message: the post
  quotes the fund with its live bar and its own Donate button.
- **Seed data:** the build ships a demo set that shows every state: holding bodies approved, in a
  network vote and frozen; asset management projects with tools, materials, a space and a loan
  to a user; funds raising (each bar colour), full and buying, receipt to approve, refunded;
  competing requests; a hand-over half done; a broken item vote; donation posts in the feed.

## Open
- Entry types: built as new integrity types, a dev reset (fine before launch; ADR 0131's
  migration covers real data later).
- How the payment provider's confirmation reaches the network (the body's own node, or the seed
  relaying the provider's webhook signed by the body).

## Consequences
Distribution of anything bought with pooled resources becomes possible. A large feature:
mockups first (Assets tab, holding body page, project Assets tab, request, fund, hand-over), then
its own plan file and launch-order slot.

## Amended 21 Dec (owner)

- **A commons management project has a place.** Opening it asks where its things are kept, and
  it can't be opened without one. The place puts it on the map, with the dashed lines to what it
  lends and gives (ADR 0154). One opened before this gets a place by a proposed edit.
- **Inventory columns:** item (where it's kept underneath), then Quantity, Storage (here now)
  and In use (lent out), on a project's Commons tab and in the network's commons table. A
  problem (broken, written off, not yet here, frozen holder) is a tag under the name.
- **A body's votes needed show beside its support:** "3 of 5 votes · needs 66%". The directory's
  `holding` read now returns `quorum`, the votes it needs this week (coordinator only, no new
  network).
- **A body for a region covers its country** for "Does a holding body cover me?": a home area
  often names only the country, so a Victorian body counts for Australia.
- A Commons tab that hasn't loaded after 15 s says so, with Try again.
