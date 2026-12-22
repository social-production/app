# UX review, 22 December 2026

Reviewer: Claude Code, scheduled run. Branch `claude/ux-review-2026-12-22`.

## Read this first: how this review was done, and its limits

- I started a **throwaway local copy** (seed node on :8080, app on :4174) in my own container and filled it with the repo's demo content. I never touched the live site.
- It worked: sign-up, log-in, create flows, project and request pages, the report and review vote, and Settings were all driven by script through the visible screens at 390 px (also 360 px, 1280 px, dark mode and the app's biggest text size).
- **This is a debug build.** I do not report general slowness. Account creation took about 36 s here. The screen only said "Setting up your node…" (see F02).
- **Not done by hand, only read from the code (marked "unseen" or "inferred"):** a full plan with phases, roles and materials; the full phase-vote chain; recurring sessions; borrowing a tool and donating (my demo asset seeding did not finish in time); creating a community and inviting people; sending a chat message; a steel-style production plan.
- **Sandbox effects, not app faults:** the place search says "Could not search places right now" (no outside geocoder in my container); the map has no pins (demo places carry no coordinates); seeded people show as "Unnamed" (open item 1 of the December audit); one seeded request shows today's date though titled "Friday".
- A few of my script clicks timed out on screens where the phone's bottom bar is replaced by a project's action bar; I treat those as script faults, not findings, except where noted.
- "Browser text at 200%": I could not test the real browser setting. I tested the app's own biggest text size, and found in the code that most text sizes are fixed in pixels, so the browser setting is probably ignored (F10).
- Each finding says **observed** (I saw it in a screenshot I looked at) or **inferred/unseen** (from the code).
- Items the December audit lists as fixed (calendar back arrow, donate wording, Borrow labels and similar) I did not re-check. Open items I saw again: the floating Support/Oppose row (audit item 3, see F19) and "Unnamed" people (item 1, F29).

## The ten problems that matter most

1. **A basketball game is not something you can simply create** (F12, stops people). A person who just wants 'Sunday 10 am at the court' meets 'values', 'Support signal' and 'phase' before anyone can be told when to come.
2. **Heavy industry does not fit (and selling is banned)** (F20, stops people). For a steel works this is both a policy block (nothing is sold, no wages, no income) and a modelling gap: no bill of materials, no tonnes or kilos, no suppliers, no safety sign-off, no equipment booking, no shifts, no quality checks, no step that needs the last step to be finished.
3. **Text is small, and the phone's text-size setting is ignored** (F10, slows people). An older person with phone text size set to Large gets no benefit, cannot pinch-zoom, and may never find the in-app setting.
4. **The signed-out front page never says what the app is** (F01, stops people). A grandma cannot tell what this is for, or what 'a thread' is. Offering 'Start a thread' to someone who is not signed in leads nowhere good.
5. **The place picker opens on the whole world** (F07, stops people). A person who does not know to pan and zoom across the world will give up. The search box is on the step behind the sheet, so it is not clear that it is the way in.
6. **The member vote on a report has no question and is hard to find** (F22, slows people). 'Yes' to what? A member who does not see the pill never learns they are being asked. 'Sized from audience of ~5' is jargon. Spam preselected may make people send the wrong reason. One brand-new account's single report put 'Under review' on the card for everyone within seconds (observed on the reporter's screen and on a second account's screen a minute later), which invites abuse.
7. **A first-time organiser hits a dead end in "Private event"** (F13, stops people). Dead end, with no explanation. And a 'private' game cannot get strangers to come.
8. **Project stages and screens do not read like building a shed** (F17, slows people). For a crew building a shed, 'Distribution Plan' (who gets the output) is a puzzling stage before the building. 'With us' is a strange label for borrowed tools. A crew cannot see at a glance: who does what, what to buy, what is borrowed, what is done.
9. **"Join" on a project is an icon without a word, and Support appears twice** (F08, slows people). The project dock hides the most important action. Meanwhile the support/oppose control appears twice (a floating row above the bar, and '100%' in the bar).
10. **"Weekly" is only a hint; each week's session is added by hand** (F14, slows people). People expect 'every Sunday' to create the Sundays, and 'skip this week' to be one button.

The owner's style preferences (floating capsules, bare icon buttons, Twitter-like look) cause three of these: unlabeled icons (F08, F11), capsules covering text (F03, F19, F27) and tiny targets. Option A: keep both and add labels beneath the icons plus bottom padding under every capsule. Option B: use labelled buttons only for the few actions a first-time person must find (Join, Sign up, Create, Sign out) and keep bare icons elsewhere. I recommend B.

## Findings by person
### 1. The 74-year-old who has never used the app

#### F01 — Front page signed out never says what the app is
- **Severity:** stops people
- **Screen / component:** Home feed (signed out), bottom nav
- **Trying to:** Open the app for the first time, signed out.
- **What happened:** A near-empty page: search bar, three tiny icons, tabs Global/Region, 'Nothing here yet' and a 'Start a thread' button (on a network with no posts). The sign-up link is only a small icon with the label 'Sign up' in the bottom bar. The sentence 'Organise useful work with the people around you.' appears only after you reach the sign-up page.
- **Why it confuses:** A grandma cannot tell what this is for, or what 'a thread' is. Offering 'Start a thread' to someone who is not signed in leads nowhere good.
- **Suggested change:** Show a short welcome card at the top for signed-out people: one sentence of what it is, two large buttons 'Join' and 'Look around'. Hide 'Start a thread' when signed out. Keep the 'Nothing here yet' state, but say 'Be the first: join and post'.
- **Basis:** observed (empty because the throwaway network had no content yet; a seeded network shows posts but still no explanation)
- **Screenshot:** `screenshots/p1-01-front-signedout.png`

![F01](screenshots/p1-01-front-signedout.png)

#### F02 — Sign-up: the 24 words are explained well, but the screen is dense and the check step asks for three words from memory
- **Severity:** slows people
- **Screen / component:** Sign-up screens
- **Trying to:** Sign up as 'Margaret'.
- **What happened:** Step 1 asks only for a username (good). Step 2 shows 24 numbered words with 'Copy all 24 words' and 'I've written them down'. Step 3 asks to retype words #4, #21 and #22. Step 4 is a five-point agreement, then 'Create account'. Account creation took about 36 s on this debug build and showed only 'Setting up your node…' under the form.
- **Why it confuses:** 'Recovery phrase' and 'node' are jargon. There is no offer to print the words or email them, and the only help is 'Copy all 24 words', which a non-technical person may not know how to use or store. 'Setting up your node…' sounds alarming. Observed that nothing tells her how long to wait.
- **Suggested change:** Say 'Your 24 secret words (like a very long password)'. Add 'Print this page' and a plain warning 'Take a photo of this screen is not safe; write them on paper'. Replace 'Setting up your node…' with 'Creating your account, this can take up to a minute' plus a spinner.
- **Basis:** observed; slowness may be debug build, the missing explanation is not
- **Screenshot:** `screenshots/p1-04-words.png`

![F02](screenshots/p1-04-words.png)

#### F03 — The floating button bar sits on top of the agreement text and the login form
- **Severity:** slows people
- **Screen / component:** Sign-up step 4 (agreement), Log-in
- **Trying to:** Reach the end of the agreement, and the log-in screen.
- **What happened:** The translucent 'Create account' capsule (sign-up) and 'Log in' capsule (log-in) float over the last lines of the text. Point 4 of the agreement is partly hidden behind the button, and the log-in capsule shows the text through it, so both are hard to read.
- **Why it confuses:** Older eyes need the button and the text kept apart. You have to scroll to read point 5 and the button hides what you are reading.
- **Suggested change:** Give these pages extra empty space at the bottom equal to the capsule height, or make the capsule solid. Same tension as the owner's liking for floating capsules: keep the capsule but add bottom padding on every page that has one.
- **Basis:** observed
- **Screenshot:** `screenshots/p1-07-agreement.png`

![F03](screenshots/p1-07-agreement.png)

#### F04 — Log-in screen shows the whole community agreement again when the device has not agreed
- **Severity:** slows people
- **Screen / component:** Log-in tab
- **Trying to:** Sign out and log back in with the 24 words.
- **What happened:** Log-in worked with the pasted words. Before the button the person sees 'Link with a signed-in device' (unexplained), a word counter '0/24 words · 24 more words needed' and the full five-point agreement again.
- **Why it confuses:** She is only trying to get back in. The second option ('Link with a signed-in device') has no explanation, and re-reading the agreement feels like starting again. No passkey explanation either.
- **Suggested change:** Collapse the agreement into one checkbox line with a 'Read' link. Explain 'Link with a signed-in device' in one line ('Use your phone to let this computer in').
- **Basis:** observed
- **Screenshot:** `screenshots/p1-13-login.png`

![F04](screenshots/p1-13-login.png)

#### F05 — Signing out is buried at the very bottom of a long Settings page, but the dialog itself is clear
- **Severity:** slows people
- **Screen / component:** Settings, sign-out sheet
- **Trying to:** Sign out.
- **What happened:** More → Settings → scroll past profile, appearance, regional, notifications, privacy, blocked people, then 'Account → Sign out'. The confirmation says 'Sign back in with your 24 words.' Also 'Your key' shows a long string like uhCAk… with no explanation. In the blocked-people box the text 'You haven't blocked anyone…' showed black, unstyled and spilling over the card edge.
- **Why it confuses:** Finding Sign out takes a lot of scrolling. 'Your key' looks like something she must keep, which competes with the 24 words.
- **Suggested change:** Put 'Sign out' in the More menu next to the name. Rename 'Your key' to 'Your account ID (for support)' or hide it under 'Advanced'. Fix the black overflowing text.
- **Basis:** observed
- **Screenshot:** `screenshots/p1-35-signout-dialog.png`

![F05](screenshots/p1-35-signout-dialog.png)

#### F06 — Feed rows use symbols and numbers with no labels
- **Severity:** slows people
- **Screen / component:** Feed card
- **Trying to:** Look at a project in the feed.
- **What happened:** Under each project: an up arrow, '100%', a down arrow, a speech bubble '2', a people icon '5', 'Share'. The top line reads 'Project · Distribution Plan · 2m'.
- **Why it confuses:** '100%' means support but nothing says so. '5' beside a people icon means members but nothing says so. 'Distribution Plan' is the project's current stage, not a kind of project, yet it sits where the kind would be.
- **Suggested change:** Write 'Support 100%', '5 members', '2 comments'. Show the stage as 'Stage: planning' on a separate line.
- **Basis:** observed
- **Screenshot:** `screenshots/p1-21-feed-with-content.png`

![F06](screenshots/p1-21-feed-with-content.png)

#### F07 — Finding something nearby needs a place picker that opens on the whole world
- **Severity:** stops people
- **Screen / component:** Place picker (Request form step 2), Region tab
- **Trying to:** Choose 'Region' to see things near me, then pick a place.
- **What happened:** Signed in with no home area: Region says 'Choose a place to see what is near it' then 'Choose a place'. The place picker I reached from the Request form opens on a world map centred off West Africa with the pin in the sea and 'Use this spot' greyed out. Typing a town in the search gave 'Could not search places right now' (the sandbox has no outside geocoder, so that part may be a test-environment fault). Even so, the map starting point is a real problem.
- **Why it confuses:** A person who does not know to pan and zoom across the world will give up. The search box is on the step behind the sheet, so it is not clear that it is the way in.
- **Suggested change:** Start the picker on the person's device location, or the home area in Settings, or ask 'Where do you live? Type a suburb or postcode' first. Put the search field inside the map sheet.
- **Basis:** observed; search failure possibly sandbox
- **Screenshot:** `screenshots/p3-04-place-search.png`

![F07](screenshots/p3-04-place-search.png)

#### F08 — Join on a project is an icon with no word; on requests it is a clear green 'Join' button
- **Severity:** slows people
- **Screen / component:** Project dock (bottom bar)
- **Trying to:** Join the community garden project.
- **What happened:** In the bottom bar the 'join' control is a small person-plus icon (accessible name 'Join project', no visible text). Next to it is a second '100%' support control. On the request page, roles have a big green 'Join' button, and tapping it filled the role at once ('1 of 1 filled · Margaret · Leave').
- **Why it confuses:** The project dock hides the most important action. Meanwhile the support/oppose control appears twice (a floating row above the bar, and '100%' in the bar).
- **Suggested change:** Label the Join icon ('Join') or make it the main text button. Show support/oppose once.
- **Basis:** observed
- **Screenshot:** `screenshots/p4-02-tab-History.png`

![F08](screenshots/p4-02-tab-History.png)

#### F09 — Messages work, empty state is friendly
- **Severity:** cosmetic
- **Screen / component:** Messages tab
- **Trying to:** Open Messages.
- **What happened:** 'No messages yet. Start a chat with someone you work with.' with a 'New message' button, tabs Personal / Public. I did not complete sending a message (a script click timed out once on a detail page where the nav bar is hidden; this may be a script fault).
- **Why it confuses:** Good. One note: on project and request pages the bottom navigation is replaced by the action bar, so Messages and More are not reachable without Back.
- **Suggested change:** Keep. Consider a 'Home' shortcut on detail pages.
- **Basis:** observed (sending not tested)
- **Screenshot:** `screenshots/p1-32-messages.png`

![F09](screenshots/p1-32-messages.png)

#### F10 — Default text is small and the 'Type size' setting is hidden in Settings
- **Severity:** slows people
- **Screen / component:** Settings → Type size; global CSS
- **Trying to:** Make the text bigger.
- **What happened:** Body text base is 13 px. In the code about 1,598 font sizes are fixed in pixels and only 11 use rem, so the browser or phone's own 'larger text' setting is ignored (inference from code; setting html to 200% in my test changed nothing on screen, which fits). Pinch-zoom is switched off in the page head (maximum-scale=1). The app's own 'Type size' (Small to Largest, 1.4×) is in Settings → Appearance, default 'Medium'. At Largest, body text grows but the top bar, tab labels and bar icons stay small, and the floating bars cover the text lines.
- **Why it confuses:** An older person with phone text size set to Large gets no benefit, cannot pinch-zoom, and may never find the in-app setting.
- **Suggested change:** Allow pinch-zoom. Follow the system text size (use rem). Ask 'Is the text big enough?' with three sample sizes in sign-up. Make the default 15–16 px.
- **Basis:** observed + inferred from code
- **Screenshot:** `screenshots/s-02-settings-largest.png`

![F10](screenshots/s-02-settings-largest.png)

#### F11 — Tap targets under 44 px in the header and project bar
- **Severity:** slows people
- **Screen / component:** Header, feed card
- **Trying to:** Tap the small icons at the top.
- **What happened:** Header icons 'Open networks', 'Open map', 'Open activity' measure 38×32 px. Feed 'Support' and 'Oppose' buttons 30×30 px, '0 comments' 32×18 px, 'Report project' 21×13 px. The tabs on project pages are 45 px high but 33–68 px wide.
- **Why it confuses:** Under the usual 44 px minimum; hard for shaky or older fingers, and icon-only.
- **Suggested change:** Raise to 44×44 px, with labels under the three header icons on phones.
- **Basis:** observed (measured in the page)
- **Screenshot:** `screenshots/p1-21-feed-with-content.png`

![F11](screenshots/p1-21-feed-with-content.png)

### 2. Weekly pick-up basketball organiser

#### F12 — There is no 'Event' or 'Game' in the create menu; a public game is a 'Proposal' that needs a vote chain to get a time
- **Severity:** stops people
- **Screen / component:** Create menu; Proposal wizard; Take part tab
- **Trying to:** Create a weekly pick-up game with a time and a place.
- **What happened:** The Create menu offers Post, Thread, Request, Proposal (NEW), Private event, Community, Channel. The 4-step Proposal form asks title, description, channel (required), and place (In person / Online / Not yet). No date, time or repeat. After publishing, the page says 'Proposal phase'. The Take part tab says 'Phase 1 of 4 · Proposal. Gather interest and name the values this should serve. No values yet. Advance unlocks after this project gets a Support signal.' The route to a dated event (from the test helpers and code): get support and members, a phase vote to reach 'Plan', file an 'Event plan' (date, times, place), then a plan vote. I did not run this whole chain by hand.
- **Why it confuses:** A person who just wants 'Sunday 10 am at the court' meets 'values', 'Support signal' and 'phase' before anyone can be told when to come.
- **Suggested change:** Add 'Event' to the Create menu for casual meet-ups with date, time, place and repeat in one form, and let it start straight away. Keep the plan-and-vote path for projects that need decisions.
- **Basis:** observed (create flow, phase text); chain to an event inferred from code/test helpers
- **Screenshot:** `screenshots/p2-06-phase.png`

![F12](screenshots/p2-06-phase.png)

#### F13 — The 'Private event' route is a dead end for a first-time user: 'Who is invited?' with a greyed Continue
- **Severity:** stops people
- **Screen / component:** Private event wizard, step 3
- **Trying to:** Try the direct route: Private event.
- **What happened:** 7 steps. Step 2 'Who can find it?' offers 'Private community' or 'Invite only'. Step 3 'Who is invited?' has only an 'Add people' search box and the Continue button is grey. A new person knows nobody on the app, so there is nobody to add, and nothing says that is why Continue is off.
- **Why it confuses:** Dead end, with no explanation. And a 'private' game cannot get strangers to come.
- **Suggested change:** Allow skipping with 'Invite later', or say 'Add at least one person to continue'. Offer a shareable invite link and QR.
- **Basis:** observed
- **Screenshot:** `screenshots/p2-11-pe-step3.png`

![F13](screenshots/p2-11-pe-step3.png)

#### F14 — Recurring: the schedule only gives a 'hint'; each week's session must be added by hand
- **Severity:** slows people
- **Screen / component:** Meetup schedule (plan wizard)
- **Trying to:** Make it weekly, change one week's time, cancel one week.
- **What happened:** From the code (screens not reached): the meetup schedule asks 'How do you meet?' with 'On a regular day — Shown as a hint; members still add each session' or 'Whenever members set one'. So the 'weekly' day is only a note, and each session is added separately, which is also how a single week is changed or cancelled. I did not see session adding or cancelling in the browser.
- **Why it confuses:** People expect 'every Sunday' to create the Sundays, and 'skip this week' to be one button.
- **Suggested change:** Generate sessions from the weekly rule, with 'This week only' / 'All future weeks' on edit and cancel, and an automatic 'cancelled' notice to those going.
- **Basis:** unseen — from the code only

#### F15 — A channel is required before you can publish, and the list has nothing for sport
- **Severity:** slows people
- **Screen / component:** Proposal wizard, step 2
- **Trying to:** Publish the proposal.
- **What happened:** Step 2 'Where should people find it?' says 'Pick at least one channel' and lists bikes, gardening, neighbourhood, elm-street (community), platform. Continue stays grey until one is chosen. 'Channel' is not explained.
- **Why it confuses:** 'Channel' is jargon, and a requirement the person did not expect. I picked 'neighbourhood' to move on.
- **Suggested change:** Say 'Pick a topic' with an example, suggest topics from the title, allow 'General' as a default, and show 'Create a new topic' in the same list.
- **Basis:** observed
- **Screenshot:** `screenshots/p2-05-published.png`

![F15](screenshots/p2-05-published.png)

#### F15b — Published proposal: the 'Details' page has no obvious next step
- **Severity:** slows people
- **Screen / component:** Proposal detail page, dock
- **Trying to:** After publishing, find out how to add time and place.
- **What happened:** The page shows the title, 'Started by Margaret', '1 member', 'Proposal phase'. The dock holds icons only: back, joined, a support/oppose pair, share, more. A floating row above it has up, '–' and down arrows. There is no 'Add a time' or 'Invite people' button on the first screen.
- **Why it confuses:** The author must guess to open 'Take part', then a stairs icon labelled only by a tooltip ('Change phase') and a '+' ('Add value').
- **Suggested change:** Show a 'What to do next' card on the author's own new proposal: 'Add a time', 'Invite people', 'Share'.
- **Basis:** observed
- **Screenshot:** `screenshots/p2-05-published.png`

![F15b](screenshots/p2-05-published.png)

### 3. A neighbour asking for or offering help

#### F16 — Requests are well designed, but the place step needs a map pin and times show in UTC
- **Severity:** slows people
- **Screen / component:** Request detail
- **Trying to:** Ask for a lift; another person offers.
- **What happened:** A Request has 6 steps (title, what you need, photos, where, ...). The page of a seeded request shows the date and time, the address, 'Roles · 0 of 1 filled' with a clear 'Driver — Someone with a car and a big boot' and a green 'Join'. Joining worked and showed 'Leave'. The feed row shows 'Help needed · Today 3:00 PM · 0 of 2 going · Join'. The time reads 'Tue, Dec 22, 2026, 3:00 PM UTC'. The 'Lift to the station on Friday' request shows today's date, which is a fault in the demo data, not the app.
- **Why it confuses:** UTC means nothing to a neighbour. A 'Join' with no message to the requester: no chance to say 'I can come at 3:15'. No confirmation that the asker is told.
- **Suggested change:** Show times in the person's local zone with the zone name only if different from theirs ('Tuesday 3 pm'). Add 'Message' beside Join. Say 'Joey has been told'.
- **Basis:** observed
- **Screenshot:** `screenshots/p1-31-joined.png`

![F16](screenshots/p1-31-joined.png)

### 4. A small crew building a shed or house

#### F17 — The five project stages and their names do not match building a shed: 'Distribution Plan' comes before 'Activity'
- **Severity:** slows people
- **Screen / component:** Take part tab, phase bar
- **Trying to:** Follow a project from proposal to finishing.
- **What happened:** The seeded project shows five bars: Proposal, Plan, Distribution Plan, Activity, Closed ('Phase 3 of 5 · Distribution Plan. Decide how outputs reach the people who need them.'). The Take part tab shows 'No plans yet. Add a plan when you are ready to propose how this should work.' History lists the votes 'Advance to Plan', 'Production plan · Raised beds and a roster', 'Advance to Distribution Plan' with 'Passed'. Roles, materials and tools do not appear on this tab; Roles appear on requests; tools live under a separate 'Commons' tab ('With us · 0', 'Funds · 0').
- **Why it confuses:** For a crew building a shed, 'Distribution Plan' (who gets the output) is a puzzling stage before the building. 'With us' is a strange label for borrowed tools. A crew cannot see at a glance: who does what, what to buy, what is borrowed, what is done.
- **Suggested change:** Rename stages to plain steps (Idea, Plan, Share out, Do it, Done), and let the distribution step be skipped when nothing is handed out. Add a project Overview with Tasks, People, Materials and Tools. Rename 'With us' to 'Borrowed by this project'.
- **Basis:** observed (phase text, tabs); plan wizard itself not driven by hand
- **Screenshot:** `screenshots/p4-02-tab-History.png`

![F17](screenshots/p4-02-tab-History.png)

#### F18 — Votes cost a lot of steps and the person voting has little guidance
- **Severity:** slows people
- **Screen / component:** Phase change sheet
- **Trying to:** Take a proposal through a vote to start building.
- **What happened:** From the helper scripts and the History tab: every phase change is a vote ('2 yes, 0 no · Passed'). Advance needs a typed reason ('State why this phase change should happen now.') and a vote. Plans are voted separately, with a 'Review and vote' sheet that asks a question about each part. Pretty heavy for a three-person crew.
- **Why it confuses:** Fine for community decisions; heavy for a small crew that already agree. Not observed by hand.
- **Suggested change:** Let a project choose 'small crew: decide by agreement' so the first phases are one tap.
- **Basis:** partly inferred from helper scripts
- **Screenshot:** `screenshots/p4-02-tab-History.png`

![F18](screenshots/p4-02-tab-History.png)

#### F19 — Support / Oppose shown twice, and the floating vote row covers list rows
- **Severity:** slows people
- **Screen / component:** Project and request dock
- **Trying to:** Read the page while the vote bar is open.
- **What happened:** On project pages a floating row (up arrow, 100% or '–', down arrow) sits above the bottom bar, and the bar also has a '100%' support button. On request pages it shows '–' with no meaning. On the Request page at Largest text, the floating row covers the 'Spotter' role text. This is still open item 3 in the December audit.
- **Why it confuses:** Duplicated control, and a '–' that means 'no votes' to a person who has never seen it.
- **Suggested change:** One control only. Start folded, as the audit suggested, and add bottom padding.
- **Basis:** observed; matches open item 3 of UX_AUDIT_2026-12
- **Screenshot:** `screenshots/s-04-request-largest.png`

![F19](screenshots/s-04-request-largest.png)

### 5. A steel producer or workshop

#### F20 — The platform's rule forbids selling and has no place for quantities, units, suppliers, safety or schedules
- **Severity:** stops people
- **Screen / component:** Create notices, plan wizard, roles
- **Trying to:** Model multi-step production with inputs, suppliers, quantities, safety, many roles and an output.
- **What happened:** Create screens carry the notice 'Direct use only: nothing here is sold' with a Read link: 'Do not charge fees, sell outputs, gate participation with money, or use this to earn income… pooled costs cover materials only — not profit.' A plan's stages have only Title, 'What happens', Starts, Ends. A role has only a label, how many are needed, a maximum and a description. I searched the code and types for quantity, unit, supplier, hazard and safety and found none. Distribution has rules (first come, lottery, equal shares, open commons, rotation).
- **Why it confuses:** For a steel works this is both a policy block (nothing is sold, no wages, no income) and a modelling gap: no bill of materials, no tonnes or kilos, no suppliers, no safety sign-off, no equipment booking, no shifts, no quality checks, no step that needs the last step to be finished.
- **Suggested change:** If heavy industry is in scope: stages with inputs and outputs (item, quantity, unit), a safety checklist that must be passed before a stage starts, roles with qualifications and shifts, supplier or source per input, and a stage dependency. If not in scope, say plainly in the first screen that the app is for community-scale, non-commercial production.
- **Basis:** unseen — from the code and the policy wording; the plan wizard was not completed by hand

#### F21 — 'Direct use only' is a wall of policy shown on every create form
- **Severity:** slows people
- **Screen / component:** Create wizards
- **Trying to:** Start any project.
- **What happened:** A green strip 'Direct use only: nothing here is sold' appears on the proposal, request and event forms, with a 'Read' link to the policy.
- **Why it confuses:** It is a rule a first-time user does not need on step one, and a business reads it as 'not for me'. It is not clear what 'direct use' means.
- **Suggested change:** Say it in a friendly sentence: 'Everything here is shared, not sold.' Link to examples of what is and is not allowed.
- **Basis:** observed
- **Screenshot:** `screenshots/p1-23-proposal-start.png`

![F21](screenshots/p1-23-proposal-start.png)

### 6. A community organiser

#### F22 — Reporting is clear to start, but the vote that follows is hard to find and its question is missing
- **Severity:** slows people
- **Screen / component:** Report sheet; review sheet; My activity → Votes
- **Trying to:** Report a bad post and see what the member vote looks like.
- **What happened:** Report form: 'Why are you reporting it?' with only two choices (Spam, preselected; Serious harm), a text box, and 'Send report', greyed until text is typed. Then 'Thanks, it's under review. Members now review it. If they agree, it's hidden for everyone and the author is told why.' Good. The vote: the card shows a small 'Under review' pill with a ⋮; another member (a founder) taps it and gets a sheet 'Under review · Reason: Spam · Description … · Delete at 4 votes cast · 71% yes · sized from audience of ~5 · Current: 1 yes · 0 no · 1 total' with buttons 'No' and 'Yes'. The sheet does not ask the question ('Should this be removed?'). The founder's 'My activity → Votes' said 'No votes waiting' at first.
- **Why it confuses:** 'Yes' to what? A member who does not see the pill never learns they are being asked. 'Sized from audience of ~5' is jargon. Spam preselected may make people send the wrong reason. One brand-new account's single report put 'Under review' on the card for everyone within seconds (observed on the reporter's screen and on a second account's screen a minute later), which invites abuse.
- **Suggested change:** Add a question line: 'Should this post be removed because it is spam?' with 'Remove it' and 'Keep it'. Show open reviews in the Votes list and the bell. Add 'Something else' with a free reason and no preselected choice. Consider showing the label only after a second member agrees.
- **Basis:** observed; Votes list lag possible
- **Screenshot:** `screenshots/p6-10-f2-menu.png`

![F22](screenshots/p6-10-f2-menu.png)

#### F22b — Handling a disagreement: no place to vote on a general question
- **Severity:** slows people
- **Screen / component:** Create menu
- **Trying to:** Settle a dispute (e.g. court time) by vote.
- **What happened:** Votes exist for phase changes, plans and reports. I found no 'Ask the group' poll in the Create menu (Post, Thread, Request, Proposal, Private event, Community, Channel). A Thread has comment replies only.
- **Why it confuses:** Disagreements go to a chat thread with no way to close them.
- **Suggested change:** Add a quick poll to Thread and Chat ('Which day? Sat / Sun') with a deadline.
- **Basis:** observed (menu); polls not found in the UI, may exist elsewhere
- **Screenshot:** `screenshots/p1-22-create-menu.png`

![F22b](screenshots/p1-22-create-menu.png)

#### F23 — Community and channel setup, invites
- **Severity:** slows people
- **Screen / component:** Create menu, networks list
- **Trying to:** Make a community and invite people.
- **What happened:** Create menu lists 'Community' and 'Channel' with no explanation of the difference. The left list says 'Join channels to see them here' and 'Join communities…'. On a phone this list is behind the 'Open networks' icon (38×32, no label). I did not walk through creating one or sending invites.
- **Why it confuses:** 'Community' vs 'Channel' vs 'Platform' vs 'Moderators' vs 'Commons' are five unexplained group words in one list.
- **Suggested change:** Explain each in one line in the menu: 'Community: a group of people. Channel: a topic.'
- **Basis:** partly unseen
- **Screenshot:** `screenshots/p1-22-create-menu.png`

![F23](screenshots/p1-22-create-menu.png)

### 7. Someone who only wants to donate or borrow

#### F24 — Commons tab: tools and funds are empty and 'Borrow' only appears when something is there
- **Severity:** slows people
- **Screen / component:** Commons tab
- **Trying to:** Borrow a ladder, or donate.
- **What happened:** On the proposal 'Tool library in the old scout hall' the Commons tab says 'With us · 0 · Nothing borrowed yet. Funds · 0 · No funds under way. See everything the network holds ›'. There is no Borrow or Donate button, because no tools were added. I started the demo asset set later, but it did not finish in my time (a demo log-in timed out), so I did not see the Borrow sheet or the Donate sheet this run.
- **Why it confuses:** A person wanting a ladder must know to look in 'Commons' under a project, or in the 'Commons' item in the left list, which is a different place. 'With us' is unclear.
- **Suggested change:** Add a 'Borrow something' button on Home. Put 'Give / Lend / Borrow' on the Create menu. Rename 'With us' to 'On loan now'.
- **Basis:** observed (empty); borrow and donate flows unseen
- **Screenshot:** `screenshots/p4-02-tab-Commons.png`

![F24](screenshots/p4-02-tab-Commons.png)

### All personas: look, devices and shared screens

#### F25 — Map shows 'Nothing on the map anywhere' on this network
- **Severity:** slows people
- **Screen / component:** Map
- **Trying to:** Look for things near me on the map.
- **What happened:** Map opens on Australia with a capsule 'Worldwide · Global · Filters' and a card 'Nothing here yet. Nothing on the map anywhere.' This throwaway network's demo places were typed without coordinates, and the geocoder is unreachable from the sandbox, so I could not judge the map with real pins. The empty text is plain.
- **Why it confuses:** Nothing to judge about pins here. The empty text is good.
- **Suggested change:** Re-check with seeded pins on the launch network.
- **Basis:** observed; sandbox/test-data effect
- **Screenshot:** `screenshots/p7-04-map.png`

![F25](screenshots/p7-04-map.png)

#### F26 — Dated or non-modern: what I see
- **Severity:** cosmetic
- **Screen / component:** Global style, desktop project page
- **Trying to:** Judge the look.
- **What happened:** Mostly modern: rounded cards, green accent, floating capsule bar, sheet dialogs. What reads as older or inconsistent: (1) very small body text (13 px) and grey secondary text; (2) the same pale grey filled boxes for everything; (3) icon-only buttons everywhere (dock, header); (4) on desktop the floating capsule is centred at the bottom of a wide screen, far from the content, and the right 2/3 of the page is empty; (5) the desktop tab is called 'Participation' where the phone says 'Take part'; (6) the search box in the desktop left list is cut: 'Find channels and commun…'; (7) a keyboard-focus outline stays on the support button on touch (black rounded box).
- **Why it confuses:** These are impressions from my own screenshots, not user tests.
- **Suggested change:** Larger type, fewer boxes, one name per tab, a content max-width centred on desktop, and labels with icons.
- **Basis:** observed
- **Screenshot:** `screenshots/v-1280-project.png`

![F26](screenshots/v-1280-project.png)

#### F27 — Dark mode is clean; floating bar lets text show through
- **Severity:** cosmetic
- **Screen / component:** Bottom nav capsule
- **Trying to:** Check dark mode at 390 px.
- **What happened:** Dark theme reads well: good contrast on request and project pages, the green Join buttons stay clear. The translucent bottom capsule lets the card text show through ('To… Borrow a drill') in both themes.
- **Why it confuses:** Distracting; reduces legibility.
- **Suggested change:** More opaque capsule background.
- **Basis:** observed
- **Screenshot:** `screenshots/v-390-dark-request.png`

![F27](screenshots/v-390-dark-request.png)

#### F28 — Same page at 360 px works; no horizontal overflow
- **Severity:** slows people
- **Screen / component:** Feed, request
- **Trying to:** Check 360 px.
- **What happened:** No overflow at 390 or 1280 (measured). At 360 the feed and request pages fit; the tab row on a project page just fits.
- **Why it confuses:** Good.
- **Suggested change:** Keep.
- **Basis:** observed
- **Screenshot:** `screenshots/v-360-feed.png`

![F28](screenshots/v-360-feed.png)

#### F29 — Open item from the December audit still there: demo people show as 'Unnamed'
- **Severity:** slows people
- **Screen / component:** Feed, member lists
- **Trying to:** Read who started things.
- **What happened:** Started by 'Unnamed' on seeded projects and posts (item 1 of the audit).
- **Why it confuses:** A test-data problem on this throwaway network, as the audit says; not counted as an app fault.
- **Suggested change:** Re-run the demo profile step, or ignore until launch reset.
- **Basis:** observed; test data
- **Screenshot:** `screenshots/p4-02-tab-History.png`

![F29](screenshots/p4-02-tab-History.png)

#### F30 — 'Open activity' (calendar icon) panel is clear but tab 'Requests' is cut off as 'Requ…'
- **Severity:** slows people
- **Screen / component:** My activity rail
- **Trying to:** See what I need to do.
- **What happened:** My activity has This week strip, tabs Coming up / Votes / Requests (cut off at 390 px, badge '1') and plain empty texts ('No votes waiting').
- **Why it confuses:** Truncated label.
- **Suggested change:** Shorten to 'Asks' or reduce padding; keep the empty-state texts.
- **Basis:** observed
- **Screenshot:** `screenshots/p6-07-rail-Votes.png`

![F30](screenshots/p6-07-rail-Votes.png)

## What is missing for the range from basketball to steel

Seen or read from the code:
- **A quick "Event" with time, place and repeat** that starts at once (F12, F13, F14).
- **Real recurrence** with "this week only" change or cancel (F14).
- **A poll** for small group decisions (F22b).
- **Quantities, units, inputs, suppliers, outputs and stage order** in a plan (F20). Roles have only a name, a number and a description; no skills, shifts or training.
- **Safety:** no safety check, hazard note or sign-off anywhere in the code.
- **Tools and materials per task:** tools live under a separate Commons tab (F17); there is no per-phase list.
- **Progress and finishing for a small crew:** I saw the phase bar and History, but no percent-done or tasks list (inferred; I did not see an active project in the Activity phase).
- **Selling and wages are forbidden by rule** ("Direct use only"). That is an owner decision, but it should be said on the first screen (F20, F21), because it rules out most commercial production.
- **A "what should I do first" card** for new members and authors (F01, F15b).
- **Not checked:** accessibility for screen readers beyond button names, language switching beyond English.

## Confusing words and plainer suggestions

| Now | Where | Suggested |
|---|---|---|
| Node ("Setting up your node…") | Sign-up | "Creating your account…" |
| Recovery phrase / 24 words | Sign-up, log-in | "Your 24 secret words" |
| Link with a signed-in device | Log-in | "Use your phone to let this computer in" |
| Your key | Settings | "Account ID (for support)" |
| Thread | Create menu | "Discussion" |
| Proposal | Create menu | "Idea" |
| Request | Create menu | "Ask for help" |
| Channel / Community / Platform / Moderators / Commons | Left list | One-line explanation under each |
| Distribution Plan | Project stage | "Sharing out" or "Who gets it" |
| Phase / Advance to … | Project | "Stage" / "Move to next stage" |
| Support signal | Take part tab | "Enough people backing it" |
| Values ("Add value") | Take part tab | "Goals" |
| With us | Commons tab | "On loan now" |
| Take part (phone) vs Participation (desktop) | Tabs | Use one name |
| 100% (beside arrows) | Feed, dock | "100% support" |
| Direct use only | Create forms | "Shared, not sold" |
| Sized from audience of ~5 | Review vote | "Counted from about 5 active members" |
| Under review | Card pill | "Members are voting on removing this" |

## What works well and should stay

- Sign-up is short, honest and ordered well (username, words, a three-word check, plain agreement). The agreement's five points are short and in plain words.
- The sign-out confirmation: "Sign back in with your 24 words."
- Report flow: calm wording and a clear "Thanks, it's under review" screen that says what happens next.
- Requests: a role list with a clear green "Join", then "Leave" and "1 of 1 filled".
- Empty states are friendly and say what to do ("No messages yet. Start a chat…", "No votes waiting", "Nothing to vote on right now").
- Dark mode contrast is good. No horizontal overflow at 360, 390 or 1280 px.
- Floating capsule bar is attractive; keep it if padded and more opaque (F03, F27).
- A built-in text-size setting exists (up to 1.4×); it only needs to be easier to find and to affect all text (F10).
- The My activity panel (week strip, plain empty states).
