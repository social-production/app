# Launch: from test network to a group using it for real

Owner, 2026-12-02: a group the owner is part of wants to use the platform. People should be on
phones and desktops (very few browser accounts), desktops should hold the network properly, and
the owner's seed node stays up as one node among many, not the thing everything depends on.
This plan orders what is left. Each item ends as a PR; owner decisions are marked **Decide**.

## What's left until launch (updated 10 Dec 2026)
The whole list, in build order. **Reset** = needs an integrity change, so it ships on
`claude/launch-dna` with the launch reset. **Owner** = waits on the owner.

**A. Assets: finish what the approved boards show**
1. Mine tab and the left-rail Assets row: done (#445).
2. Donating inside the app (ADR 0140, proposed). The donor pays the body's own Stripe link in an
   in-app window, and a purchaser's desktop confirms it with a read-only key. No reset.
   Payment options per body (Stripe, PayPal, another page, bank details; the donor sees
   whichever the body set up): done (#447). In-app window: done (#449). Auto-confirm: built on
   `claude/launch-dna` (sealed key B7, desktop polling); not yet tried with a real Stripe account.
3. Getting it there: collect, delivery, or fund the delivery, on a request (board "Request").
   **Reset.** Built on `claude/launch-dna`: `AssetRequest.getting` (`Collect`, `Delivery`,
   `Fund`), the sheet's three-way choice, the rows' label, and "Fund it" going straight on to
   Start a fund for the delivery.
4. A body's page: how many purchases each purchaser made: done (`claude/assets-polish`).
   Its insurance line needs a new body field: **Reset**. Built on `claude/launch-dna`:
   `insurance` on the body and each purchaser change (carried like `pay`),
   `set_holding_insurance`, and the Details row with a purchaser's Change.
5. Asset names for borrowers on a project's Assets tab: done (`claude/assets-polish`).
6. Private events borrowing assets: done (#450, 8 Dec).
7. Russian for the rest of the asset screens: done (`claude/assets-polish`).
8. Demo assets on the local dev network only (ADR 0139): done (`tests/e2e/demo-assets.mjs`, refuses any non-local URL).

**B. The launch reset (`claude/launch-dna`, merge only when the owner says "launch")**
1. Founding seats: the first two accounts become founders, and no founders are written into the
   code. Built; hashes recorded.
2. Blocking a person: the private `Block` entry (ADR 0133). **Reset.** Built on `claude/launch-dna`
   (entry, `block`/`unblock`/`my_blocks`, folding in chats, comments and feeds, Settings list).
3. Chats check the invitation when someone joins (D5 gap 1). **Reset.** Built on `claude/launch-dna`:
   a signed `Admission` is the chat's membrane proof (SEEDLESS D5).
4. Deactivation's reader rules (D2). Built on `claude/launch-dna`, and **no reset after all**: the
   readers are coordinator code (directory standing, the active count, the board, project tallies).
5. The test `wipe` markers go. Done on the branch.
6. Distribution rules in the Distribution plan: first come, lottery, equal shares, open commons,
   rotation (§6; mockup approved). **Reset.** Built on `claude/launch-dna` (ADR 0141): the rule
   in the plan, `Claims` links, the shared draw, the wizard step and the Take part card.
7. The body's Stripe read-only key, sealed to each purchaser and held by every full node
   (ADR 0140 item 3), so payment confirmation doesn't depend on the seed. **Reset.** Built on
   `claude/launch-dna`: `BodyKeys` links, set/open/reshare, the body page's Payment key section
   (desktop only). The desktop's Stripe polling comes after, with no reset.
8. Anything else that needs a reset: A3 and A4 are built; add any asset fields found missing
   while building A.
9. After it: the owner and their wife sign up first. Then reseed the dev network only, never live
   (no demo data on the real network).

**C. Before inviting the group (§7)**
1. **Owner:** the desktop log-in with an existing phrase, checked on the owner's PC (ADR 0128).
2. **Owner:** make the desktop update key and add it as a GitHub secret (`docs/DESKTOP_UPDATES.md`).
   Then the first signed release, and a check that an installed app updates itself.
3. Optional (**Owner**): Apple developer account and a Windows signing certificate, which remove
   the "unknown app" warning.
4. Real-phone checks: QR camera, iOS Safari install, Android browser.
5. A second gateway while browser accounts remain, so the seed isn't the only host.
6. The seed forgets a deactivated browser account's keys, chats and sign-ins 30 days after it
   leaves: done (#409, ADR 0133).
7. One full pass of every screen at 390px in light and dark, and on desktop, on the launch
   network before anyone is told.
8. Data across updates (ADR 0131): the migrate driver on the seed and the desktop. Needed only by
   the first reset *after* launch, but it must work before real data exists.

**P. Phone apps (owner, 9 Dec: before launch; ADR 0143)**
Owner, 9 Dec: no launch until the phone apps are ready. The Apple membership waits until the
owner can afford it; until then the iPhone build stays green for the simulator (no account
needed) so it's ready to sign the day the membership starts. The phone apps share `ui/`,
`native/` and the zomes with the website and desktop, so every change reaches them; the
nightly `phones.yml` build catches anything that breaks them.
1. Android: the Tauri Android target, phone-only code switched off (updater, Help the network,
   feed index), a CI build (**APK and AAB build, unsigned, 9 Dec**), a signed APK on Get the app. **Owner:** an Android upload key as a
   GitHub secret.
2. iPhone: patched `sysinfo`, `netdev` and `libc`, the Tauri iOS target, a CI build on GitHub's
   macOS machines. **Builds for the simulator (9 Dec).**
   **Owner:** Apple Developer Program, distribution certificate and App Store Connect API key
   as GitHub secrets.
3. Both on the owner's own phones: sign up, log in with a phrase, chats, a project, notices.
4. Store listings: privacy policy page, screenshots, description. **Owner:** Google Play account
   and its 14-day closed test (12+ testers); App Store review.

**D. After the group is in**
1. Running without the seed (§8, SEEDLESS.md): about 5 always-on desktops, two bootstrap/relay
   servers run by different people, every hosted account moved.
2. A real holding body (**Owner** or the group): its application, approval vote and pay link.
   Assets on live start then.

## 1. Network page (first, mockup before building)
A page from More › **Network** for everyone; desktops get the controls. **Owner picked mockup B**
(three tabs: Network, This device, Help), 2 Dec; ADR 0132.
- **What everyone sees:**
  - nodes online now, by kind: desktops holding everything, desktops holding a slice, phones,
    seed and community nodes, and browser accounts hosted on a seed;
  - total data in the network;
  - how many copies of each public space exist (healthy at 3+ while small, 20+ once sharded);
  - whether the network shards yet: everything is a full copy until about 30 always-on full
    nodes (ADR 0037);
  - the bootstrap and relay servers people can reach, who runs them;
  - how ready the network is to run without the seed (the switch-off rule in SEEDLESS.md).
- **What a desktop adds:**
  - what this device holds and how much space it uses;
  - Storage: light / share a slice / keep everything, and a "use at most N GB" limit;
  - Help the network: run a bootstrap and relay server (today in Settings, ADR 0094; moves here).
- **What a browser account sees:** that its keys and chats live on a seed, and how to move to the
  app.
- **Backend (D1):** the `health` heartbeat carries the node kind, app version, storage mode and
  data held; the index counts heartbeats from the last day. Coordinator-only, no reset.

## 2. Keep data across updates (C2) — the biggest blocker
No more wipes once real people are in.
- Reads accept old and new entry shapes, so most changes ship as coordinator updates.
- When integrity must change: a rare, announced reset where each person's app exports their own
  data from the old network and writes it into the new one.
- ADR first, then the export/import and a scenario that proves a project, a chat and a profile
  survive a reset.
- **Done 2 Dec:** the CI reset guard (`happ/dna-hashes.txt`), the `migrate` zome (export, import
  with hash swap, proof links between old and new hashes) and a scenario of two people moving.
  **Found:** replayed history breaks time rules (weekly vouch cap, late votes), so migrated
  records carry their original signed action and the launch integrity judges them at that time
  (ADR 0131 amendment). **Next:** the driver on the seed and the desktop, needed only for the
  first reset after launch (the launch itself starts fresh, section 3).

## 3. One planned launch reset (after 2)
Every change below needs a reset anyway, so they ship together, once:
- The test founders (whose phrases are public in the repo) go; the first two accounts become
  founders instead.
- Chats check the invitation when someone joins (D5 gap 1).
- ~~Deactivation's reader rules (D2)~~: coordinator-only in the end, built on the branch.
- Blocking's private `Block` entry (ADR 0133), if the owner approves it.
- The `wipe` marker in the three dna.yaml files goes.
- Distribution rules (section 6), if their records are integrity data.
- One person on several devices at once (ADR 0175, `MANY_DEVICES.md`): approved; ships earlier, with its own reset of the test network, so it can be tested before launch.
- **Decided (owner, 2 Dec, restated):** the first two accounts made on the launch network are its
  founders; the owner and the owner's wife make them before anyone else is told. If someone else
  gets there first, the owner resets again. No founder key is written into the launch code.
  How (proposal, ADR to come): the launch DNA names no founders, only the seed's own key; the
  seed gives a founding seat to the first two accounts it signs up, and the directory's rules
  accept at most two seats from that key, checked on the seed's own chain, so the order is real.
- **Decided (owner, 2 Dec):** nothing moves to the launch network. Today's data is test data, so
  the launch is a fresh start, not a migration. The migrate zome and driver (section 2) stay for
  the first reset after launch, when real people's data must survive.

## 4. Desktops that update themselves (C1)
- Tauri's updater fed from GitHub Releases, signed with a free Tauri key.
- **Owner:** create the update key and store it as a GitHub secret (Claude writes the steps).
- **Built 2 Dec (ADR 0134):** the updater in the app, an Update button on Network › This device,
  and CI that numbers, signs and publishes once the key exists. **Owner's steps:**
  `docs/DESKTOP_UPDATES.md`.
- Optional, for non-technical installs: Apple developer account (US$99 a year) and a Windows
  code-signing certificate. Without them people see an "unknown app" warning on first install.

## 5. Phones as the main client
- **No new repositories.** `native/` is a Tauri 2 app, and Tauri 2 builds Android and iOS from the
  same crate (ADR 0021). The mobile conductor already cross-compiles in CI (ADR 0020).
- **Android (D4):** an Android target in `native/`, a build in CI, sideloadable APK first, Play
  Store after the store checklist. Push without the seed (D3) is decided when it lands.
- **iPhone:** blocked upstream (ADR 0020: `sysinfo 0.38` doesn't build for iOS). We don't have to
  wait: we already vendor a patched Holochain (ADR 0053), so a patched `sysinfo 0.38` with the
  iOS fixes can go in the same way (ADR 0020's option b). Fallbacks: a thin iOS client that
  talks to a desktop, or the browser through a seed.
- **Owner, 2 Dec:** phones come last, after everything else here.
- Browser sign-up stays, but the page nudges people to the app (section 1).

## 6. Distribution rules
A project's Distribution phase decides how what it produces reaches people (software is simply
"published"; vegetables or tools need rules). Today a distribution plan is free text. It should
pick a rule the members vote on:
Owner's rules (2 Dec):
- **First come, first served:** requests are filled in order until it runs out.
- **Lottery:** requests in a window, then a random draw.
- **Equal shares:** everyone who signals before a cut-off date gets an equal share; the date is
  set when the production and distribution are ready.
- **Open commons:** take what you need, on trust (a library, a pantry, a seed library).
- **Rotation:** a tie-breaker after the other methods; whoever missed out last time goes first.
- Still to discuss: by need, and standing orders. Not offered: anything priced or weighted by
  hours worked.
- The rule shows on the project's Take part tab with the queue or the draw, so it's clear.
- **Mockup approved (owner, 2 Dec):** https://claude.ai/artifact/BrhGTeMNNDexmZVQLzaHLB. The rule is
  part of the Distribution plan members vote on; the lottery's draw is seeded from the hash of all
  entries, so every member's app gets the same winners; rotation puts last time's misses first.
- **Hand-outs (owner, 9 Dec):** the rule is agreed in the Distribution Plan phase; people join
  a standing interest list whenever they like; each hand-out (an activity on a stage of the
  distribution plan) serves the list by the rule. Whoever took a role at the hand-out, or the
  receiver, ticks people off (with how much they took), which takes them off the list; the other
  side can dispute a tick. A lottery and equal shares take walk-ups for whatever is spare. It
  sits under the Activity calendar. Leaving the list asks first (ADR 0141).
- **Produced batches (owner, 9 Dec; ADR 0142):** the plan only ticks the methods a project may
  use (the five above plus deliver to other projects). During Activity any member registers what
  was made from the + menu (photo, amount and unit, optional use-by, one of the plan's methods);
  members confirm it by vote. Each batch is its own dated item with its own list and draw. Past
  use-by is flagged until a member checks it. A delivery names the receiving project and goes by
  a drop-off activity or a delivery service; it stays "On the way" in both projects until members
  there vote it arrived. Registering more of something already in stock moves the people still waiting onto the new batch. Mockup: https://claude.ai/artifact/PiqPLUvdbgAaMU2iz7i2Jq.

**What can be distributed today (owner, 2 Dec).** Asset holding and tracking don't exist yet: a
project can't hold money or means of production, so there is no way to fund inputs. Until that
is designed, distribution is in practice limited to:
- software and other digital work (simply published);
- informal goods and help that volunteers bring themselves (food, shelter, tools they own).
The rules above apply to those now; anything bought with pooled resources waits for assets.

## 6a. Asset holding and tracking (to discuss with the owner, 3 Dec)
How a project holds and accounts for money and means of production: what it owns and who looks
after it, how inputs are funded and spent, how members see every movement, and how this fits
"nothing priced or weighted by hours worked". **3 Dec:** the owner answered 28 questions;
the model is ADR 0136, **accepted** with mockups; build plan `docs/plans/ASSETS.md`. Built on the
dev network now, shipped with the launch reset.

## 7. Before inviting the group
- Desktop log-in with an existing phrase, checked on the owner's PC (ADR 0128).
- Terms people accept at sign-up; deleting your account in the app; blocking a person works.
  **2 Dec:** none existed (deactivation did). Mockup and ADR 0133 **approved** (without "hate"):
  https://claude.ai/artifact/LeWUKdxsAYNN6eqEQQU4Y3. Blocking needs a new private entry, so it
  ships with the launch reset (§3); terms and the Leave page need none. Gap: the seed keeps a
  deactivated browser account's keys and chats.
- Service members can decline a request (done 2 Dec, #398; removed again 10 Dec at the owner's request: requests stay open until planned, ADR 0113; askers can still cancel).
- The weekly vouch limit fits a group joining at once. **Checked 2 Dec: it fits.** The cap is 5
  vouches per person per 30 days (`sp_governance::VOUCH_CAP`), and Full takes 2. Four founders
  make 10 people Full; those 10 can vouch 50 more at once, so a group of 30–40 is all Full in two
  rounds. Everyone votes from day one anyway (ADR 0118); Full adds vouching, bot marks and lifts
  the new-member cap of 10 things a week. No change needed.
- Real-phone checks: QR camera, iOS Safari install, Android.
- A second gateway while browser accounts remain (hosted agents use the seed's memory).

## 8. Running without the seed (after the group is in)
The switch-off rule stays as in SEEDLESS.md: about 5 desktops online most of the day for a few
weeks, two bootstrap/relay servers run by different people, and every hosted account moved.

## Order
1 (mockup, then build) → 2 → 3 → 4 → 7 → invite the group → 5 → 6 → 8. Items in 7 that need no
reset can land any time.
