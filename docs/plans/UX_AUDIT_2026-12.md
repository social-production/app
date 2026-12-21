# UX audit: calendar, links map, commons, donate (21 Dec 2026)

This audit covers the features built 18–21 Dec. I checked every screen on the live network at phone width (390 px), as a guest and as Ann (a founder with 34 projects). I had already fixed and merged the commons and calendar fixes in PRs #560 and #561. Everything in "Fixed" below shipped in PR #562.

## Fixed

**Right rail and calendar**
- **Slow first load.** The rail took about a minute to show anything for someone in many projects. Each project is read through the hosted account, about 50 s for Ann's 34. Your plans are now saved on the device, so the rail and calendar show at once on the next open and refresh behind. The saved copy is wiped on sign-out.
- **The wait now explains itself.** While the first load runs, it says "Loading your plans… The first time can take a minute." It used to look stuck.
- **Back button.** The calendar page's Back button was a ‹ chevron beside the month title, so it read as "previous month". It's now a ← arrow.

**Links tab**
- **Slow list.** It took 25 s for guests and up to 110 s signed in, because every link is checked one by one. Voted links now list straight away from the network's index, and open votes fill in after, with "Loading open votes…" meanwhile.
- **Map button.** "Show links on the map" was a lone pill. It's now a full-width row with an icon and the line "Its web: voted links and what moved", the same style as the QR card above it.

**Donate**
- **"Raised" key.** The key showed "Raised" even at $0, which read as something already raised. It now shows only once money is in.
- **Card and bank together.** A body taking both card (Stripe) and bank transfer gets one sentence naming both, instead of the card-only wording.
- **Copy button.** The bank transfer reference has a Copy button. Getting it wrong is the commonest way a transfer goes unmatched.

**Commons tab and the Borrow sheet**
- **Shorter labels.** "Borrow from the commons" is now "Borrow", so the two buttons fit side by side on a phone. The empty text is now "Nothing borrowed yet.", and the bottom link "See everything the network holds ›".
- **Why Send is greyed out.** The Borrow sheet says what's missing: "Pick what you need first.", "The return date must come after the start." or "Tick the borrowing waiver to send it."
- **Search.** The search says "What do you need?" with an example ("A ladder, a trailer, a hall…"), and the second tab is "Search all".

**Holding body page**
- **Votes needed.** It reads "needs 66% and N votes", or just "needs 66%" when the number of active voters can't be counted (for guests).
- **Managers table.** It showed "Commons management" when the project's name failed to load. It now uses the project's listed name, or "Open the project".
- **Pay links.** These were shown as long raw addresses. They now show the site's name, e.g. "donate.stripe.com ↗".

**Russian** translations for all the new wording.

## Follow-up (PR #564, 3:46 am)
The owner chose: item 1 is left to the launch reset; item 2 fixed (see ADR 0159: median call 12.8 s → 1.1 s, project page 48 s → 14 s on live); item 3 by adding room under every tab; item 4 "Managed by"; items 5 and 6 as suggested ("Nothing here yet: move the map"; no block for a cover that can't load).

## Still open (at the time of the audit)

1. **Demo people show as "Unnamed".** Maya, Tomás, Sam and the other demo personas have no profile on the network (search finds only Ann and Bob). The demo script made their accounts but their profiles never published. This is data, not code, and the launch reset clears it. If you want the demo to look right before then, a session can re-run the profile step.
2. **Slow hosted reads in general.** A signed-in person in many projects waits: the commons page takes about 27 s, the Links tab's open votes about 100 s, and the rail about 60 s the first time. The cache and index fixes hide most of this, but the cause is the gateway answering each project one at a time through a hosted account. That needs the seed-node logs (Railway) to diagnose. It's in the desktop prompt.
3. **The floating Support / Oppose row covers list rows.** Before you vote, the row sits open above the bottom bar (ADR 0125), and on the Commons and Links tabs it covers the last inventory row until you scroll. Guests see it too, though they can't vote. Two options: start it folded for guests, or give tab content enough bottom padding to clear it. Your call.
4. **"Kept by (commons management project)"** in Start a fund is jargon. A plainer label would be "Who will look after it".
5. **Map filters say "Show 0 places"** when your saved home area has nothing in it (Ann's default is San Francisco). It should say "Nothing here yet. Move the map or widen the area."
6. **The Kitchen's details page** shows an empty grey cover block when a project has no cover photo. Better to hide it.
7. **Dark mode and desktop width** were not re-screenshotted after tonight's changes. Everything changed uses theme colours, but a look on your phone in dark mode is worth it.

## What I didn't test

- Real phones (touch swipes on the calendar, the Donate sheet's height with the keyboard open).
- A real Stripe payment.
- The links map with many links at once. The demo has a handful.
