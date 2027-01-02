# Changelog

What changed on the test network, newest first. Moved out of the README on 15 Dec 2026; [STATUS.md](../STATUS.md) has work in flight.

## Up to 15 Dec 2026

**M3 governance (plans, phase returns, project values, links) and M4 chats (project chat, direct and group messages) and notifications are live** on the test network: https://ui-production-333c.up.railway.app
(it runs alongside the current FastAPI site; that site is unaffected). Latest (25 Nov, late): rolling 7-day active counts, active-only vote populations, group photos and co-managers (accounts and chats reset, demo reseeded).

What works today:
- **A first chat from a computer arrives in 5 to 8 seconds, not up to 3 minutes (3 Jan, 12:11 am Melbourne, no reset, ADR 0217).** When somebody new joined, the server filed nothing for minutes, so everyone's news waited.
- **The server waits for nobody while it checks what people write (2 Jan, no reset, ADR 0215 and 0216).** Half-sent records, deletes and a busy database no longer hold up everyone else's news.
- **History shows decisions about commons (2 Jan, no reset).** Gifts, funds, loans and requests were left out of it, for everyone.
- **The rest of what the real phone and computer showed (2 Jan, no reset, ADR 0214).** Hanging up shows at once on the other side. New message lists everybody in one go (15 s before in the Linux app), a chat with somebody new opens straight away, it shows sooner in the other person's list, and who has just joined can be found. Signed out, the server hands over what was decided. Darker backdrop behind pop-ups in dark mode, side panel words no longer cut off in most cases, and the microphone box no longer says "phone" on a computer.
- **The Linux app runs on systems from 2024 on, and its window opens sooner (2 Jan, no reset, ADR 0213).** Since about 22 December the download needed the very newest Linux. Everywhere, the app opens at once on whichever Home tab you left.
- **A call that can't connect says why (2 Jan, no reset, ADR 0201).** "Couldn't connect", and whether "Only call directly" has to do with it, in place of codes, on both screens.
- **The Linux app makes and takes calls (1 Jan, no reset, ADR 0212).** With the call engine browsers use, in the app's own download (8 MB more). Relays, "Only call directly" and everything else about calls work as on the other apps. Not tried with a real microphone yet.
- **Calls use the relay from the first moment (1 Jan, no reset, ADR 0201).** Unless either person has "Only call directly" on. Sound after about 4 s between different networks (9 to 12 on 31 Dec), in the lab; the call still goes direct where it can. The privacy page says what a relay sees.
- **What a real phone and computer showed (1 Jan, no reset).** Home, Global and Region switch again after you leave the feed and come back. Accounts from before the reset of 27 Dec ring again. Somebody signed in no longer sees "Sign in / Sign up" while the app starts, and the + is there from the start. Pulling the calendar down reloads it. Android's Back closes the map and stays on the page. "Show calls on the lock screen" shows at once that it is allowed. A chat on a computer fits its window. Calls between two networks have sound about 3 s sooner (6 to 8 s in the lab, 9 to 12 before). The Linux app says that it can't make calls yet; they come before the launch.
- **The feed is there as soon as the server is back (PR #665, live 31 Dec, 1:05 pm Melbourne, no reset).** The server keeps its list of public spaces in a file, so a restart no longer leaves the feed, Discover and search loading: 1.8 s instead of 11 to 18 in the lab (ADR 0211).
- **A chat opens sooner after the app was closed, and the calendar shows whole (live 31 Dec, 10:05 am Melbourne, no reset; #664).** A chat takes about 2 seconds instead of 2.4 on a slow phone. The calendar no longer says "Loading your plans…" and fills in on a new device, and pulling it down asks the server even in its first seconds.
- **A chat on a phone fills the screen again, and tabs show news (PR #663, live 31 Dec, 7:27 am Melbourne, no reset).** The Chat tab of a project, event or request had been a thin strip at the top since 29 Dec. A role somebody left could go on showing as taken in Take part, so nobody else could be suggested for it.
- **Notifications open sooner (PR #662, live 31 Dec, 6:05 am Melbourne, no reset).** For somebody in 64 projects about 4 seconds instead of 5 the first time, and 2.6 instead of 3.8 from the feed. The latest show first, older ones load below. The bell no longer re-reads projects where nothing new was written; if someone was offline when they wrote, it can take up to 15 minutes to show
- **Members' computers can pass calls on (PR #661, live 31 Dec, 12:12 am Melbourne, no reset).** Network › Help has a new card, "Pass calls on". Once members said yes to a computer, it can carry a call between two phones that can't reach each other, if the seed can't. One vote covers this and waking phones. It can't hear the call and isn't told who is calling. "Push relays" is now "Relays" and says what each one does
- **"Only call directly" (PR #660, live 30 Dec, 9:50 pm Melbourne, no reset).** A switch in Settings › Privacy, off at first and for this device only: calls never go through a relay, and more calls will fail. The other phone stays away from relays too. A call that finds no way says that the switch is on.
- **The first feed after signing up in an app no longer waits (PR #659, 30 Dec, no reset).** Usually 3 seconds instead of 5, and 7 instead of 28 for somebody quick (measured on Linux). The parts it needs come ready-made in the app, so the Android download is 70 MB instead of 54. iPhones are unchanged.
- **The apps open sooner (PR #658, live 30 Dec, ~6 pm Melbourne, no reset).** Opening the app again shows your last feed in about 2.6 seconds instead of 9 (measured on Linux). The feed appears whole after signing up, and a feed whose storage is slow to answer waits 2 seconds, not 20
- **Pages open whole and sooner (PR #657, live 30 Dec, ~10:57 am Melbourne, no reset).** One loading animation, then the whole page with its names; a page seen before shows at once. Pull a page down to reload it. Signed out, anything that needs an account asks to sign in and brings you back. On a computer: 1 to 3 columns, width, plain feed or cards, and light, dark and language when signed out. Directions open from the Android and desktop apps; a common under "Needs attention" opens its own page; About's bar hides on scrolling. ADR 0202 to 0206.
- **Deleting an account really deletes, and 18+ (PR #615, live 29 Dec, 5:02 pm Melbourne, no reset).** Deleting empties the profile, takes down the person's posts, threads and comments, then closes the account; projects, events and requests stay without the name. Joining asks for two ticks: 18 or older, and the agreement. Public pages for privacy, child safety and the agreement, with [brackets] until the owner's name and contact are filled in. People can be reported from their profile.
- **Calls have sound (28 and 29 Dec, no reset).** On the owner's phones: 3 seconds to sound over a hotspot, 7 with both on mobile data. The app finds a direct way where there is one; where there isn't, the seed passes the encrypted sound on. No company's relay. ADR 0200 and 0201.
- **Around calls (29 Dec, no reset, not all tried on a phone yet).** A Speaker button in the Android app, the caller's picture, full-screen ringing that the app asks for once, notifications for private messages, the real logo in notices, and the microphone question only the first time.
- **A private message tells you while the app is closed (PR #646, live 29 Dec, not tried on a phone yet, no reset).** Direct and group chats, on Android and in browsers with notifications on: one notification for each chat, with who wrote and how the message starts. Muted chats and people you blocked stay quiet, and Settings › Notifications › Messages switches it off. Calls on Android get a Speaker button that knows Bluetooth headsets, and notifications show the real logo.
- **Android phones ring while the app is closed, proven on a real phone on 28 Dec (PR #644, live 28 Dec, 12:27 pm Melbourne, no reset).** Google refused every wake-up our server sent to Android, because of one name in it. The name is changed in the server and in the app, so a phone needs the new version (0.1.167 or later). A call where no sound can get through now says so; before, it just kept counting.
- **Everything built since 24 Dec, on a fresh network (PR #642 with #643, live 27 Dec, 9:30 pm Melbourne, network reset).** Accounts stayed; what was written before stayed behind.
  - **Votes:** you can undo a vote for 5 seconds, and change it until the decision is made (10 times at most).
  - **Safety:** one moderator can remove child abuse material, and everyone can see who removed what. Enough reports of it hide something at once. Members can vote out any moderator. What the network's rules refuse counts for nobody.
  - **Chats and calls:** delete a private chat from all your devices; a chat you started opens at once when the other phone is off; sending in long chats is faster; calls no longer hang up on themselves.
  - **Look and feel:** the same yes, no, back and next buttons everywhere; a tidier app on big screens; on a phone the percentage stays in the middle of a project's bar, and the field you type in stays above the buttons.
  - **Phones:** an Android phone can help the network while it charges on Wi-Fi (off until you turn it on), and the update pop-up waits until sign-up is finished.
- **The new Android app is published: 0.1.159, a 52 MB download (PR #638, 26 Dec, 9:00 pm Melbourne, no reset).** It has everything in the next line. It is smaller because the network's files are packed in once instead of several times. It is on the same network as the website and the PC apps; 0.1.156 was on one of its own.
- **Still signed in after a network reset, a faster first project, and a stricter server (PR #635, live 26 Dec, 5:13 pm Melbourne, no reset).** After a network reset you stay signed in as the same person. Signing up works when another of your devices is off, and finishes by itself if the app was closed halfway. Projects open faster on phones and names no longer stay "Unnamed". The server checks more of what other devices send. The website and the PC apps have it since then, and the Android app since 9:00 pm (0.1.159, PR #638).
- **The Android app opens (no reset, 24 Dec).** It used to close at once on every phone. It also keeps clear of the clock, the buttons and the keyboard, and each new version is opened on a virtual phone before it can be downloaded. ADR 0179.
- **Signing up in an app no longer hangs; pale green icon everywhere (no reset, 24 Dec).** The server ignored a newly installed app in part of the network for up to five minutes, so signing up could stop after one; it now notices new devices within 10 seconds (ADR 0178). The website, PC and phone icons are the same pale green with a bigger logo. Blocked people in Settings is a tidy card. Text you are typing in a plan or an edit survives the page refreshing behind it.
- **One account on all your devices (network reset, 24 Dec).** Use your phone, PC and the website at the same time as one person with one vote; chats, projects, read marks and settings are on each. Settings › Devices lists them. Add one by scanning its code or typing three words, without your 24 words; remove a lost one with them. Signing out offers a copy of your chats first. Activities can list safety steps people tick before joining. Fixed too: two people signing up in the same second, and chats that could lock a browser out.
- **Coming back keeps your page (no reset, 23 Dec).** The app no longer reloads when you return to it; new posts wait behind a button. The PC and Android apps say when a new version is out.
- **Share a fund without donating (no reset).** Share is its own button in the Donate popup: you write the post, tap Post and it says it is up. After paying, "I've paid" thanks you and offers to share that you gave. Nothing is posted before you say so. A shared fund's post no longer has a gap under it.
- **Borrow where you see it, shared funds, and a clear map (no reset).** Tapping a commons item offers Borrow, on the Commons page and on the project that keeps it: for yourself (only that group votes, and you sign the hand-over yourself) or for a project or event you're in. A fund shared as a post shows the fund, with its bar and Donate, in the feed and on the post; posts already shared are repaired. A fund looks the same in feed cards, in posts and on a project's details: one row with its bar and a Donate button. On the map nothing sits at the top, where a phone's camera is, and My location stays while a card is open. The map's two round buttons are one size and stacked. When a page has several open votes, No and Yes are no longer pushed out of sight by Next on a phone.
- **Links and commons, tidied (no reset).** On the map, any pin you tap opens its own card, also while another place's links are showing; Links then lists what that place is linked to and how, with a way back. On a phone's small map the card takes the search bar's place, so the pins stay in view. A project's Links tab has one row a place, and its Commons tab starts with what needs someone. The Commons page is lists instead of number tables ("1 of 2 free"), with filters a tap away and an item's details before you leave the page. Commons items come in three kinds (Tools, Supplies, Spaces). Fixed too: since 18 Dec, Propose a link couldn't find a project still in its proposal phase, and since 19 Dec your own vote never showed on a holding body's page, nor could it be taken back there.
- **A project's fund shows with its other details (no reset).** The Details tab asked for the fund only once the date, place, members and phase were on screen, so its row pushed in after them. It is now read with them, and is there at once on a page you've opened before. A slow fund holds the page back 1.5 seconds at most.
- **Save a copy of a chat; first pages for the commons (no reset).** A chat's menu saves it as one file that opens in any browser without the app, photos included, with an optional password; Settings › Account does the same for every private chat. The whole chat goes in, back to its first message. The empty Commons, Holders and Funds pages say what they are for and how to start. ADR 0169.
- **Helping the Network in plain words (no reset).** The desktop app's Help tab shows four ways to help and whether each is on; a "meeting point" is tested from outside before it turns on; the app can start with the computer (off by default), hidden behind an icon near the clock. ADR 0168.
- **"Still loading" after a server restart; pinch-zoom (PR #583, no reset).** The feed, map, profiles, channels and communities used to say "Nothing here yet" for 4–5 minutes after a restart; they now keep loading and say why. Pages can be pinch-zoomed.
- **Shorter donate line, rounded desktop icon (PR #581, 23 Dec 2026, no reset).**
- **Save a copy of a chat; first pages for the commons (no reset).** A chat's menu saves it as one file that opens in any browser without the app, photos included, with an optional password; Settings › Account does the same for every private chat. Only the newest 200 messages per chat go in for now, and the popup says so. The empty Commons, Holders and Funds pages say what they are for and how to start. ADR 0169.
- **Helping the Network in plain words (no reset).** The desktop app's Help tab shows four ways to help and whether each is on; a "meeting point" is tested from outside before it turns on; the app can start with the computer (off by default), hidden behind an icon near the clock. ADR 0168.
- **"Still loading" after a server restart; pinch-zoom (PR #583, no reset).** The feed, map, profiles, channels and communities used to say "Nothing here yet" for 4–5 minutes after a restart; they now keep loading and say why. Pages can be pinch-zoomed.
- **Shorter donate line, rounded desktop icon (PR #581, 23 Dec 2026, no reset).**
- **What you just made shows at once (no reset).** Since 21 Dec, a new session, vote or edit could stay hidden until a reload, when a background refresh ran while it was being saved. Shared answers are now forgotten after a write as well as before it (ADR 0159).
- **The server does far less work per read (PR #582, no reset).** Holochain started a new copy of the program each time our code named a kind of link or record, dozens of times a page; it now remembers the answer. Votes, standing and links are read together instead of one by one. On a local server `list_plans` took 875 ms instead of 3,886 ms for four pages and `get_project` 998 ms instead of 2,528 ms for seven, with identical answers (ADR 0167). Live figures: STATUS.md.
- **Every chat scrolls back to its first message (no reset).** Only the newest 200 messages could be seen. Older ones now load as you scroll up, and a pin, quote or link to an old message opens it. Long comment threads show in full. ADR 0171.
- **Russian is complete, and server messages speak your language (PR #591, 23 Dec 2026, no reset).** About 1,100 texts that showed in English in Russian are translated (by machine). Messages from the server with a number or name in them, "Load failed", calls, and phone notifications that can't be opened are translated in all ten languages.
- **What you just made shows at once (no reset).** Since 21 Dec, a new session, vote or edit could stay hidden until a reload, when a background refresh ran while it was being saved. Shared answers are now forgotten after a write as well as before it (ADR 0159).
- **Logging in after a break no longer fails now and then (no reset).** An account idle for 10 minutes sleeps on the seed, and the once-a-minute sleep check could put it back to sleep in the middle of a log-in. ADR 0149.
- **The server does far less work per read (PR #582, no reset).** Holochain started a new copy of the program each time our code named a kind of link or record, dozens of times a page; it now remembers the answer. Votes, standing and links are read together instead of one by one. On a local server `list_plans` took 875 ms instead of 3,886 ms for four pages and `get_project` 998 ms instead of 2,528 ms for seven, with identical answers (ADR 0167). Live figures: STATUS.md.
- **The calendar slides, and its rows line up (no reset).** A swipe carries the month or week along with your finger, the next one beside it, and it glides into place; the arrows glide too. Someone who asked their device for less motion gets no glide. The things on a day were each centred by their own width; they now start at the same edge.
- **The app in ten languages (PR #589, 23 Dec 2026, no reset).** Spanish, Mandarin, French, Hindi, Portuguese (Brazil), Indonesian, Bengali and Arabic join English and Russian. The app opens in your device's language if it is one of these; change it in Settings › Language. The new eight are machine translations. Arabic reads right to left. Weekday letters, session dates and channel names now follow the chosen language too.
- **Only your own language is downloaded (PR #580, 23 Dec 2026, 9:07 am Melbourne, no reset).** The Russian words left the app itself, which is 263 kB smaller for everyone else, and the layout can read right to left (ADR 0166).
- **Signing out of the desktop app can't quietly lose an account (PR #585, no reset).** It deletes the computer's copy only once other computers would give all of it back, asked the way a log-in asks. Meanwhile it says "Saving your account to the network…", and leaving early warns that the account may be lost for good. Before, it only checked that one server listed the profile (ADR 0092).
- **The page you open goes ahead of the bell, chats and activity rail (PR #584, no reset).** They send at most 8 reads at a time and stop while a page loads, so an open page no longer waits behind about 45 of theirs. On a local server held to one processor, a project's title took 0.8 to 1.3 s to show, down from 1.3 to 3.4 s (ADR 0161).
- **The server does far less work per read (PR #582, 23 Dec 2026, 4:21 am Melbourne, no reset).** Holochain started a new copy of the program each time our code named a kind of link or record, dozens of times a page; it now remembers the answer. Votes, standing and links are read together instead of one by one. On a local server `list_plans` took 875 ms instead of 3,886 ms for four pages and `get_project` 998 ms instead of 2,528 ms for seven, with identical answers (ADR 0167). On live, a signed-out project page shows in 2.3–3.9 s, down from 5.4–7.0 s.
- **Start-up check once per account (PR #579, 23 Dec 2026, about 12:18 am Melbourne, no reset).** Every call took a lock and read the account's history to see whether its setup was finished; now it remembers (ADR 0165). Page times on live didn't measurably change.
- **The database key stays out of the server's logs (PR #577, 22 Dec 2026, 11:49 pm Melbourne, no reset).** Slow replay-check writes also say whether they waited or the disk was slow.
- **Server updates reach sleeping accounts; one request for many projects tried (PRs #573 and #574, 22 Dec 2026, 8:55 and 9:42 pm Melbourne, no reset).** One sleeping account used to stop a deploy's new server code reaching the accounts after it; now each gets it, at the latest when it wakes. The bell, chats and rail also read projects through a combined `glance` request, which made the bell slower on live, so the next change switches it off. ADR 0163.
- **Only your own language is downloaded, and the app can read right to left (no reset).** The chosen language's words load before the app starts, so no English flashes first and nobody downloads the others. Dates and numbers follow the chosen language. The layout, swipes and arrows mirror for right-to-left languages; Arabic itself comes later (ADR 0166).
- **Every text in one list, ready for more languages (PR #576, 23 Dec 2026, 12:45 am Melbourne, no reset).** Buttons, errors, stage names and map buttons that stayed English in Russian now go through translation, and a bad link says "This page isn't available". `docs/STRINGS.md` lists every text; CI fails when it is stale, when visible text isn't wrapped or when a translation's slots differ (ADR 0164).
- **The seed queues its database writes (PR #569, 22 Dec 2026, 7:54 pm Melbourne, no reset).** Every call, reads included, writes a replay-check record to the seed's one conductor database; up to 17 connections raced for its lock and a one-row write could take 1–9 s when the seed was busy. They now queue in order (ADR 0162), and the gateway's own database stops blocking readers on each write. Seed node only.
- **Loans list replays each commons project once (PR #570, 22 Dec 2026, 7:44 pm Melbourne, no reset).** `my_loans` replayed the managing project's decisions once per loan, so it took about 30 s for Demo Founder Ann on live. It now replays once per project.
- **Project pages open faster (PR #568, 22 Dec 2026, 7:20 pm Melbourne, no reset).** The open page goes before the bell, unread and rail refreshes. Votes read each voter's standing once, through a new directory extern `standing_histories`, instead of making one call per vote. `active_among` reads only the asked members. Live, as Ann at phone width, the title shows after about 4–4.5 s, down from 14 s (the commons page took 12.6 s on its first open). Repeat visits show the saved copy (#566). ADR 0161.
- **The desktop and Android apps start again (PR #567, 22 Dec 2026, 7:06 pm Melbourne, no reset).** Since PR #540 a notification setting the plugin rejects stopped both apps at startup (the nightly desktop test had failed every night since 19 Dec). Android now gets the logo icon and green colour with each notification instead.
- **Project pages show a saved copy at once; commons projects need a channel (PR #566, 22 Dec 2026, 5:34 pm Melbourne, no reset).** A project you opened before shows straight away and then refreshes. A commons management project must now be shared to a channel or community, and the demo commons project was voted into #gardening on live. ADR 0160.
- **Faster pages for people in many projects, and audit follow-ups (PR #564, 21 Dec 2026, 3:46 am Melbourne, no reset).** Background refreshes (bell, unread chats, right rail) share identical reads and read 4 projects at a time, the bell refreshes every minute and the rail every 3 minutes (ADR 0159). On live, for a founder in 34 projects: the typical call went from 12.8 s to 1.1 s and a project page opened in 14 s instead of 48 s. Also: room under every project tab for the Support / Oppose row, "Managed by" in Start a fund, "Nothing here yet: move the map" for zero places, no grey block for a cover that can't load, and the Links tab's two rows closer together.
- **UX clean-up after an audit (PR #562, 21 Dec 2026, 3:05 am Melbourne, no reset).** The rail and calendar show your plans at once from a saved copy; the Links tab lists voted links straight away and its map button is a full row; Donate has a Copy button for the bank reference and no "Raised" key at $0; the Borrow sheet says why Send is greyed out; holding bodies show votes needed and pay links by site name; the calendar's Back is a ← arrow. Report: docs/plans/UX_AUDIT_2026-12.md.
- **Commons columns and votes needed, a capped blue Donate, Donate from the feed, calmer calendar swipes, commons projects with a place (PRs #560 and #561, 21 Dec 2026, 1:16 am Melbourne, no reset).** Inventories read Item, Quantity, Storage and In use. Holding bodies show "3 of 5 votes · needs 66%" (the directory's `holding` read returns `quorum`; coordinator only), and a body for a region counts as covering its country. Donate shows your gift in blue after what's raised, caps a typed gift at what's left, and names only the body's real ways to pay; a feed card's Donate opens the sheet over the feed. The Commons tab gives up after 15 s with Try again. Calendar swipes must be quick and clearly sideways, times sit in a fixed column with Finished / In progress tags, and the rail's calendar button sits in the This week card. Opening a commons management project asks where its things are kept; the demo commons (Northcote) and its two events (Brunswick East, Edinburgh Gardens) got places by vote, so their dashed links draw on the map. Live: Donate over the feed with the A$120 cap and "Pay by card or bank transfer", the inventory columns, the commons' links web.
- **The calendar as in the mockups, a bottom-sheet Donate, links webs that fit the map (PR #558, 19 Dec 2026, 3:03 pm Melbourne, no reset).** My calendar opens on the month: the month and year as the title (tap for any month of any year, swipe or ‹ ›), a solid dot per kind on busy days, and the chosen day's plans in a card below; Week shows the strip and the next days. "What's on near me" is a small switch with settings (2–50 km; events, sessions, help requests; your channels and communities). Donate is a bottom sheet on phones. On the map a pin's card offers Links; a shown web replaces the pin's card and the map fits every place in it, loading their pins; linked spaces without a place use their first session's. Live: Donate's sheet starts partway down the screen, the calendar opens on December 2026; the links index change waits for the seed's rebuild.
- **Donate in two steps (PR #556, 19 Dec 2026, 2:06 pm Melbourne, no reset).** The Donate sheet's first screen is the approved mockup (fund, bar, amounts, username and sharing switches, where the money goes, Donate) with "Card, Apple Pay or Google Pay on the next step". Donate then shows "Pay {amount} to {body}": its payment pages, bank details, the reference to copy, and Back; a body with one payment page and no bank details opens it straight away. Live: the bank details only appear on the second step, no page errors. The commons cache from #555 is live too: the commons page loads in about 3 s and the fund row in 4–5 s (it took 28–53 s).
- **Map lines only between pins you can see, a faster commons, the Donate sheet as approved (PR #555, 19 Dec 2026, 1:32 pm Melbourne, no reset).** Links skip pins inside a cluster's count; places without a spot have no lines and the Online tray is gone. The seed keeps the commons' reads (holding bodies, inventories, funds, requests) in a short cache, and the app reads them there first, so the fund row, a project's Commons tab and the commons page open at once after the first look (ADR 0157). The Donate sheet follows the mockup: your gift on the bar, amounts, Show my username (recorded under your name from Stripe), Share it as a post, Where your money goes (ADR 0158).
- **Map links between visible pins, plain card dates, a fund row on Details, the activity rail for members, a public commons (PR #553, 19 Dec 2026, 12:30 pm Melbourne, no reset).** The map filters' Links section is chips like the others (Hidden/Shown, the five kinds, Current only/Include past), and with every link shown a line draws only while both its pins are on screen. Dates on feed cards read as plain text. A project's or event's fund under way is a Details row with its bar, opening Donate. The right rail never shows for signed-out people and, on phones, is the left rail's width with no ×. The commons page, holding bodies and the guide open to everyone; the gateway's guest reads add holding bodies and assets' inventory, funds and requests (ADR 0156).
- **A links map and My calendar; founders work on the launch network; demo data on live (PRs #547–#551, 18–19 Dec 2026, Melbourne, two network resets).** The map's filters get a Links switch: voted links solid, automatic ones (lent, used up, produce, bought by a fund) dashed with arrows, places without a spot in an "Online" tray, and a project's Links tab opens its web on the map; events and requests can be linked by vote (ADR 0154). My calendar (`/calendar`): a week strip and day list, a month view with month and year pickers, a near-me switch and "Add to phone calendar"; the right rail opens with My activity, a Calendar button and This week, full-screen on phones; dates on cards and pages open it (ADR 0155). The launch network named the wrong key for founding seats, so nobody could become a founder; fixed (#548), and #550 reset all three networks together after #548's directory-only reset stopped existing accounts logging in. Demo founders "Demo Founder Ann" and "Demo Founder Bob" hold the seats until the real launch's fresh start; fake holding bodies are named "Demo …" (ADR 0139 amended).
- **The launch network is live for testing (PR #545, 18 Dec 2026, 9:10 pm Melbourne, network reset).** The site starts on a fresh network: test accounts and content stayed on the old one, and the first two accounts to sign up become the founders (ADR 0135). It brings blocking, invitation checks on chats, asset requests with delivery and insurance, Stripe confirmation off the seed, data carried across future resets (ADR 0131), push relays, and real-name usernames in any alphabet (ADR 0153).
- **Swipe to open the side rails on phones (PR #543, 18 Dec 2026, 7:20 pm Melbourne, no reset).** Swipe right for channels and communities, left for activity; the opposite swipe closes them. Swipes on photos, the map, text fields and sideways-scrolling strips are left alone.
- **App and notification icons are the logo on green (PR #540, 18 Dec 2026, 4:25 pm Melbourne, no reset).** The desktop and Android app icons were a plain green square, and Android notifications showed a generic "i"; both now use the README logo, as the website and browser notifications already did. Arrives with the next nightly desktop and Android builds.
- **Threads say "Created by" (PR #538, 18 Dec 2026, 1:43 pm Melbourne, no reset).** A thread's author line read "Asked by", but threads aren't always questions; requests keep "Asked by".
- **Full-screen photos swipe from anywhere (PR #536, 18 Dec 2026, 1:30 am Melbourne, no reset).** A swipe beside the photo, not only on it, steps to the next one (or closes, downward), and dragging there no longer scrolls the feed behind.
- **Reopening a chat keeps its photos; linked photos stay outlined (PR #534, 18 Dec 2026, 12:11 am Melbourne, no reset).** Going Back and opening the same chat again no longer shows broken photos, and the outline around a linked photo message (yours included) sits outside it, around the name.
- **Profiles and chats open with their images in place; guests see photos (PR #532, 17 Dec 2026, 11:13 pm Melbourne UI, seed 11:26 pm, no reset).** A profile shows its cards, comment photos included, in one go; a chat shows once its newest photos are loaded; a linked chat photo is scrolled to and outlined (it used to land off screen). Signed-out visitors now see photos and edits on posts, threads, requests and comments.
- **Profiles, channels and communities load once and keep your place (PR #530, 17 Dec 2026, 10:36 pm Melbourne, no reset).** Their feeds show in one go (no cards shuffling in after), and Back returns the card you tapped to the same spot, as on the main feed. A linked chat photo is outlined like a linked message.
- **Back puts the card you opened where it was on screen (PR #528, 17 Dec 2026, 9:56 pm Melbourne, no reset).** It used to go to the top.
- **Back keeps your feed place; the app opens on the feed and reloads the page when you return (PR #526, 17 Dec 2026, 8:14 pm Melbourne, no reset).** Back from a card lands on that card again (since #522 it fell to the top). Opening the app starts on a freshly loaded feed; coming back to the open app after a minute reloads the page you're on and keeps your place (ADR 0152). The Home feed shows an error with a retry instead of "empty" when its first read fails.
- **Thin folded comments and a bigger comment photo button (PR #524, 17 Dec 2026, 7:18 pm Melbourne, no reset).** A folded comment is one thin row ("+ N replies") and eases shut instead of jumping; the photo button in the comment bar is bigger. Two flaky nightly scenarios (`scope_pictures`, `feedback_comments`) now wait for the network properly.
- **Photos on threads, requests and comments; edit and delete your own posts, threads and comments (PR #522, 17 Dec 2026, evening Melbourne, no reset).** Threads and requests take up to 10 photos; comments up to 4 (two tiles, "+N"), photo-only too; chat and comment photos show on profile and Home rows. Your own ⋮ menu edits a post's or thread's words, title and photos ("Edited") or a comment ("· edited"), and deletes them. Post photos on cards are bordered; request cards put "Help needed" above the place; the "platform" channel no longer shows as a project chat; folding a thread comment no longer jumps; a chat photo always names its sender.
- **Log-in on a fresh network, a seed that restarts itself when stuck, tidy distances (PRs #516–#518, 16 Dec 2026, Melbourne).** Logging in with a recovery phrase no longer hangs when the network has no profiles yet; the seed restarts itself if project spaces stop opening for 10 minutes; far-off places read in whole kilometres.
- **Cleaner project-link code and lint, organisation page matches the app README (PRs #512–#513, .github #1, 16 Dec 2026, Melbourne).** Links that open a project on a tab, vote or comment are read in one documented place (`detailLinks.ts`); a lint rule that doesn't apply to a root-served app is off, removing 103 suppression comments; the GitHub organisation page now shows the same walkthrough pictures, features and roadmap as the app README.
- **README walkthrough, and a new activity always opens on its first step (PRs #508–#510, 16 Dec 2026, Melbourne).** The README follows one project, the Footscray community kitchen, through propose, decide, plan, do and share in five phone pictures; group-chat, place-picker and project-domain code is split into smaller files; after creating an activity, the next one no longer opens on Check and create.
- **Browser accounts sleep when idle, pins name their spot, assets are the Commons, merged branches are tidied (PRs #500–#506, 15 Dec 2026, late Melbourne).** A browser account nobody has open for 10 minutes sleeps on the seed and wakes in about a second on return; a pin placed on the map is named and can jump to your location; request cards show the next-session tile; the project screens' code is sorted into folders (`docs/CODE_MAP.md`); 345 merged branches were deleted, and new ones are deleted on merge.
- **Leaving asks first, joining comes before taking a role, typed places land on the map and a pin can be placed by hand; faster project pages; README with screenshots (PRs #493–#498, 15 Dec 2026, late Melbourne).**
- **The Assets page lists holding bodies faster, Browse a group shows its assets as they load, the device-link scanner is styled when opened directly (PRs #483–#485, 15 Dec 2026, afternoon Melbourne).**
- **Asset forms record in the right project, asset votes are listed and named, posts wait for their photos (PRs #477–#481, 15 Dec 2026, morning Melbourne).**
- **Photos load with their posts and hide their details on a tap in full screen (PR #474, 15 Dec 2026, ~1:30 am Melbourne).**
- **Back to the feed puts the card you opened at the top, and post photos seen before don't reload (PR #465, 10 Dec 2026, Melbourne).**
- **Planning a request shows the new session on the Activities tab (PR #460, 10 Dec 2026, early morning Melbourne).** The requests browser test passes against the launch network.
- **Requests tab, linking a device by three words, log-in fix (PR #458, 9 Dec 2026, 11:24 pm
  Melbourne; no reset):** collective services get an Activities · Requests tab; the bottom bar
  shrinks to its buttons when the back button is off; a signed-out browser signs in by showing a
  QR code or three words that a signed-in device scans or types (Settings › Devices); log-in no
  longer fails when one of a person's cells on the seed won't run; Android notifications show the
  Social Production mark.
- **Android and iPhone app builds (PR #455, 9 Dec 2026; no reset):** the desktop app's code now
  builds an Android APK and Play bundle and an iPhone app (simulator for now) every night;
  unsigned until the store accounts exist, so not offered yet.
- **Distribution and access plans pass in projects that began as proposals (PR #453, 9 Dec 2026,
  12:41 am Melbourne; no reset):** such projects can now leave their third phase.
- **Private events borrow privately (PR #450, 8 Dec 2026, 6:25 pm Melbourne; no reset):** lenders
  see only "A private event"; organizer-run events approve their own requests at once.
- **In-app donations window (PR #449, 8 Dec 2026, 6:13 pm Melbourne; no reset):** Donate opens a
  body's Stripe or PayPal page in an app window or pop-up with a donation code; borrowers see
  asset names; purchases list per purchaser.
- **Payment options per holding body (PR #447, 8 Dec 2026, 4:48 pm Melbourne; no reset):** a body
  lists any of a Stripe link, a PayPal link, another payment page and bank details when it applies;
  its founder and purchasers change them on its page; Donate shows each one set (ADR 0140).
- **Assets › Mine and the rail's Assets row (PR #445, 8 Dec 2026, 4:24 pm Melbourne; no reset):**
  a private first tab: what's with you, what waits for a vote, the bodies you buy for, and your
  named donations. It opens there when you have anything. The left rail lists Assets under
  Platform and Moderators. Everything left before launch: `docs/plans/LAUNCH.md`.
- **Hand-overs for both sides (PR #443, 8 Dec 2026, 2:34 pm Melbourne; no reset):** a loan's
  hand-over sheet shows each step (sent, received, back) with who signed, when and photos; the
  borrowing project signs "received". A holding body's page lists its assets and every fund it
  holds; requesting an asset can search the whole network.
- **Network asset tables (PR #442, 8 Dec 2026, 12:55 pm Melbourne; no reset):** More › Assets
  has Assets, Asset management, Holding bodies and Funds tabs (search, filters, pages); feed cards
  with a fund show its progress and Donate.
- **Loans and how to pay (PR #436, 8 Dec 2026, 11:03 am Melbourne; network reset):** an asset
  management project lists what it has lent; its members sign each item handed over and back,
  and can vote to write off a loan 30 days overdue. Overdue loans flag (never block) the
  borrower's next request. Holding bodies show their own payment link or bank details, and a
  fund's Donate button points there with the fund's name as the reference. More › Assets shows
  your own loans, to you only.
- **Recording payments (PR #440, 8 Dec 2026, 9:22 am Melbourne):** a holding body's purchasers
  record each donation their account shows, or a refund, under the fund's row. The network
  never holds money (ADR 0139).
- **Asset requests (PR #437, 8 Dec 2026, 1:59 am Melbourne):** members ask an asset management
  project for an asset from their project's Assets tab (Lend or Used up, dates, waiver); both
  groups vote, and the first request to pass for those dates wins. Asset votes show in Take part.
- **Assets, screens (PR #434, 8 Dec 2026, 12:33 am Melbourne; Assets tab in #435):**
  More › Assets lists holding bodies to Support or Oppose, each with its own page (purchasers,
  opening its asset management project) and a set-up guide by country. Where no body covers
  you yet, it points to starting one. Projects and events get an Assets tab (inventory, funds,
  requests).
- **Assets, records (PR #424, 3 Dec 2026, 10:41 pm Melbourne, network reset):** holding bodies
  apply and the network keeps voting on them; approved bodies hold assets and funds, open an
  asset management project, and lend, hand over and refund through votes. Feed cards carry a
  project's fund (the screens come next).
- **Photos (PRs #427–#428, 3 Dec 2026, night):** posts hold up to 10 photos (four in the feed
  with "+N"); full screen they slide, have a thumbnail strip, fill a solid black screen, and
  profile photos show as circles. Profile covers open full screen. The activity rail's tabs are
  icons with count badges.
- **Owner fixes (PR #426, 3 Dec 2026, evening):** the activity rail opens every time, map
  distances count from your own pin, About tabs hide on scroll, session times no longer run into
  titles.
- **Desktop updates, ready to switch on (PR #401, 2 Dec 2026):** once the update key is set
  (`docs/DESKTOP_UPDATES.md`), desktops show "Update to … and restart" on Network › This device.
  Light desktops now count on the Network page (#402).
- **Data survives resets, groundwork (PRs #395–#397, 2 Dec 2026, evening):** CI fails a PR that
  would reset a network by accident; each person's own records can be moved into a new network,
  with references to other people's records following them (not yet run at a real reset). The
  Network page shows the app version and only the network's own data. Members of a service can
  decline a request (#398).
- **Network page (PR #393, 2 Dec 2026, 6:15 pm Melbourne):** More › Network shows nodes online by
  kind, data, copies, sharding progress and the without-the-seed checks; desktops choose their storage
  and run a bootstrap and relay from it.
- **Fresh test network (2 Dec 2026, 2:55 pm Melbourne):** wiped (#387) and reseeded as a Melbourne
  economy: a skatepark in Plan, rubbish and courier services, software with pull requests, a kitchen,
  meetups, requests, posts and threads. Calm network error with quiet retries (#386).
- **Map stacks and pin pictures (PR #384, 2 Dec 2026, ~2:10 pm Melbourne):** things at one spot
  stack behind one pin and a tap lists them; only the zooming circles show numbers; pins show
  their space's picture; the map's distance stays visible beside Filters.
- **Activity map and share (PR #382, 2 Dec 2026, 12:40 pm Melbourne):** Show on map from an
  activity opens the map at 2 km with its project selected; Share opens the app's share sheet; an
  opened activity is marked with a ring like a linked reply.
- **Feed card facts (PR #380, 2 Dec 2026, 12:04 pm Melbourne):** a card's next session is a date
  tile with Join; its place and source code are plain lines under it.
- **Take part tabs (PR #376, 2 Dec 2026, 10:38 am Melbourne):** a software project's Take part
  splits into Activities and Code; past sessions read plainly (Done, Didn't happen, Nobody signed
  up), past sessions fold under the upcoming ones and open from a tapped past day (#378), and
  the page clears the dock.
- **Pins and a prebuilt Network software (PR #371, 2 Dec 2026, 12:55 am Melbourne; projects reset):**
  channels and communities pin up to three items from the ⋯ menu (by vote, or at once in an
  organiser-led private community). #platform pins the Network software, which a founder's first
  visit now founds already in Activity with its plan and values. Software projects show their
  source link on feed cards. The demo is reseeded.
- **Profile QR code and scanner (PR #372, 2 Dec 2026, 12:38 am Melbourne):** Settings › Profile
  shows your own QR code to save or share, and scans codes with the camera or from a photo. A
  profile's code shows the person with Follow; a project's or event's code from its Links tab opens
  that page.
- **Phones ask desktops for the feed (PR #340, 2026-11-29 evening Melbourne, SEEDLESS B3, ADR
  0124):** a desktop that runs the index announces itself and answers feed asks from other
  people's devices over Holochain; a phone or light desktop with an account asks up to three of
  them before falling back to the gateways. Phase B of the seedless plan is done. Also: feed
  cards colour your own Support or Oppose again (#341), the nightly scenarios are green again
  (#338), and `docs/UX_MAP.md` indexes every screen, dock, sheet, card and button (#339).
- **The desktop app builds its own feed (PR #336, 2026-11-29 Melbourne, SEEDLESS B2, ADR
  0123):** the desktop runs an archivist agent and the same index as the seed node, so its
  feed, search, channels, map and Region come from the device itself, with no gateway (checked
  on a desktop with no gateway at all). It uses about 550 MB more memory; Storage "light" turns
  it off. Phones get it from desktops since B3.
- **Pushes and bot reviews (PRs #330–#334, 2026-11-26 Melbourne):** every notification kind
  sends a push (comments on what you started, bot review asks); reply cards name the thread,
  post or event; anyone can vote in a bot review, on a card in the vote sheets' style; the
  demo accounts sit on the Platform's moderator board; a service's dock keeps its words (one
  Request, one + Add, the repository votes in Phase).
- **Map, activities, plan review, requests (PRs #303–#316, 2026-11-25 Melbourne):** a tapped
  map pin shows the item's picture and its next sessions; the map list uses the feed's cards;
  public places are exact and requests approximate; activities are made in four steps with a
  calendar and time wheels; plan review asks one question per screen; profile photos crop;
  new members start 10 things a week (a directory reset); "help requests" are now "requests".
- **The owner's mockup replies (PRs #271–#276, 2026-11-24 day Melbourne):** only Full members
  vote (and count); events with no set date; the home-screen app reopens where you were; one
  share sheet with quote posts; liked comments; docks of three; Create plan and Link a project
  in the create look; pictures and covers for projects and events (a project network reset;
  the demo content was reseeded with art); the details header with a full-width cover and the
  picture beside the channel; likes and replies on profile comments; Home area from the place picker.
- **Create dock, permission sheets, chat pages, photo crop (PRs #265–#269, 2026-11-24 ~2 am
  Melbourne):** create flows in the joined dock style; short sheets before the browser asks for
  the microphone or notifications; a project chat's page from Messages; drag and zoom a photo
  into its frame; a profile's home area opens the map.
- **The owner's notes of 23 Nov (PRs #261–#264, 2026-11-24 overnight Melbourne):** a vote
  that passed only on votes without Full standing shows as not passed, and says why; joining
  or signalling no longer bumps a project up the feed; notifications start from when you
  joined; faces show photos everywhere; Telegram-style pin/mute and public chat tiles; places
  open the map full screen; Region sorts Nearest or Soonest with distances on cards; About's
  Why is rewritten; many button and sheet fixes. Design questions wait in the Owner Notes
  Mockups artifact.
- **Moderators sheet and sign-up (PRs #237–#239, 2026-11-19 morning Melbourne):** the
  Moderators sheet is redesigned (rounded cards, plain-words progress, a floating dock);
  account pages open the real sign-up page and return you after.
- **Smaller docks, Russian sentences, demo moderators (PRs #233–#235, 2026-11-19 morning
  Melbourne):** docks and the bottom bar are a size smaller (signed out, a compact capsule);
  the map's capsule is joined like every dock; notifications and history read fully in
  Russian; the Moderators board has three demo moderators seated.
- **One look for votes and docks (PRs #228–#231, 2026-11-19 Melbourne):** every dock, the
  bottom bar included, is joined segments that never cut a button off; every vote sheet (phase,
  edit, update, plan, pull request, merge, merge rights) reads the same: kind, what's decided,
  the proposal, one count, No | Yes in the dock.
- **Russian (PRs #226–#227, 2026-11-18 night Melbourne, ADR 0114):** a general language picker
  (Settings › Appearance, the More menu and the sign-in page, so guests can switch too); the
  first open follows the device's main language; every screen's own words are in Russian
  (people's posts stay as written).
- **Requests, push and #platform merges (PRs #219–#223, 2026-11-18 evening
  Melbourne):** collective requests stay open until planned and read Not met after their time;
  personal services are gone; decided votes send push (phases, plan leads, approved pull
  requests and awaiting merge, bot reviews, removals); on #platform software projects only
  platform moderators record merges (#222); the desktop app shows the computer's own
  notifications (#223).
- **Feeds, notifications and requests (PRs #213–#218, 2026-11-18 afternoon Melbourne):** Global
  names the people you follow (with their picture) and leans towards your channels and
  communities; notification icons match the map pins; push for follows, shares, invites, roles,
  phase votes, new activities and service requests; the Request service sheet is modernised.
- **Display timezone and privacy switches (PRs #210–#212, 2026-11-18 ~12 pm Melbourne):**
  Settings › Appearance has a Display timezone (activity, event and request times show and are
  typed in it); Privacy has web's three hide switches (profile activity and posts for
  followers only, and out of followers' Home feeds; display rules, ADR 0112, no reset). Adding
  an activity late on a plan's day no longer starts it in the past.
- **Your activity, People and empty pages (PR #208, 2026-11-18 10:16 am Melbourne):** the right
  rail is "Your activity" with Coming up, Votes and Requests tabs and counts; People rows open
  the person with place and standing and a search box; empty Invites and Feedback use the app's
  empty state.
- **Directions, places that open their pin, and the map bar (PRs #205 and #206, 2026-11-18
  9:37 am Melbourne):** Directions offers Google Maps, Apple Maps, Waze, the phone's own map
  app or OpenStreetMap; a place on a card or page opens the map with that pin's card showing;
  the phone map bar reads "Place · distance" with Filters (now holding Upcoming / Include past)
  and the list; loading shows a green line, pulsing pins and a short count. History's sheets say
  what was decided with a bar to the 66% mark; signed-out visitors see a profile's comments.
- **Map pins by kind and a calmer opening (PRs #202 and #203, 2026-11-18 1:39 am Melbourne):**
  map pins are round, coloured by kind with the feed's symbols; crowded pins merge into a
  count, things at one spot share a counted pin, and a tapped pin opens a card with Directions
  and Open. Feed card icons use the same bold colours. The opening screen shows from the first
  paint, sign-in buttons go straight to sign-up, feed filters survive a refresh, cards show a
  short place, and loading text became skeletons. Melbourne demo content is on the map.
- **Mentions notify, and tidier map and region controls (PRs #196–#198, 2026-11-17 evening
  Melbourne):** @mentioning someone in a chat sends them a notice; guests' chat "Sign in" fits
  the message bar; the Region distance is one tap, location errors say what to do, place search
  is steady while typing, and the map's fullscreen fills the screen. Sheets dock × and actions
  in one capsule, the map's distance is a sheet of chips, and an empty map says what to try (#200).
- **Feed filters everywhere and clearer empty pages (PRs #193 and #194, 2026-11-17 8:28 pm
  Melbourne):** channels, communities, the Platform and profiles can filter their feeds by
  type, order and time like Home, and Home's type filter works; every empty feed or list says
  what is missing and offers one next step. Feed rows show a channel's name without its picture.
- **Pictures for channels and communities, and open #platform votes (PRs #190 and #191, ADR
  0109, 2026-11-17; directory and project networks reset, live ~5:02 pm Melbourne):** a channel
  or community takes a picture and a cover when created, and changes them by its own vote (or
  its organizers); the pictures show on its page, feed-row tags, tag sheets, the rail and
  Discover. Any Full member may vote on a #platform project, members or not.
- **Loading, sign-up and Settings fixes (PRs #183 and #182, 2026-11-17 2:35 am and 3:07 am
  Melbourne):** project, event and request chats look like Messenger; a thin loading line and
  skeleton rows while pages load; a breathing-logo opening screen; each sign-up step fits a
  phone screen; sheets put × and their action in one floating dock; side panels run past the
  dock; Settings › Regional's place sheet and a new Distance row; "Show back buttons". UI only.
- **Organisers see everyone invited to an event (PR #181, ADR 0111, 2026-11-17 1:35 am
  Melbourne; project network reset, live 2:07 am):** sending an invite also records it on the
  event, so the member list's Invited side (next UI PR) can list who was invited, by whom and
  when. Test data on the project network was wiped by the reset; directory accounts kept.
- **Chats like Telegram, full-screen search, new report sheets (PR #177, 2026-11-17 12:20 am
  Melbourne):** three-capsule chat header, bubbles with the time inside and a tail, a chat's
  person page, a search page with recent searches and channels to explore, ⋮ as a bottom
  sheet, and a two-reason report form with a confirmation. UI only, no reset.
- **Phone feeds hide the bars on scroll (PR #176, 2026-11-17 12:18 am Melbourne):** the top bar
  and bottom nav slide away while you scroll down and come back when you scroll up. UI only.
- **Push notifications, first half (PRs #166, #168, 2026-11-16 6:03 and 7:45 pm Melbourne, ADR
  0108):** Settings → Notifications has "Push notifications on this device" and "Show what it's
  about"; the seed keeps browsers' push subscriptions and listens for notice signals from the
  people it hosts. The zomes don't send those signals yet, so no push arrives yet. No reset.
- **Sign-ups (PR #170, 2026-11-16 7:45 pm Melbourne):** the seed allows 50 sign-ups or restores
  per address a day (was 5).
- **Demo content on live (2026-11-16 evening):** demo people (maya_k, tomas_b, priya_r) with a
  project, a service with a request, an event, proposals, threads, posts, help requests and
  direct messages (`tests/e2e/demo-content.mjs`, fixed for the new create flows in PR #173).
- **Profiles and comments (PR #172, 2026-11-16 8:20 pm Melbourne):** Home and profiles show
  Global's rows, with comment rows; your profile has a cover photo, camera buttons and an edit
  sheet; comments show their author's photo and use one composer with a Replying-to bar; feed
  photos open full screen with swipe and zoom. UI only, no reset.
- **Polish pass (PR #171, 2026-11-16 8:01 pm Melbourne):** create flows ask one question per
  step and preview the feed card before publishing; the map's filters are a bottom capsule;
  Links and History show vote cards; signed-out visitors see no Notifications or Messages. UI
  only, no reset.
- **Plans, phases and feedback redrawn, Convert, profile covers and comment notes (PR #163,
  2026-11-16 7:25 pm Melbourne, live 7:39 pm; ADRs 0106, 0107):** the Plan, Phase and
  Feedback screens in the soft look; a phase-sheet vote converts a project into a new
  proposal with a lineage link both ways; profiles get a cover photo, and Home and profiles
  show "commented" rows. **Directory and project network reset**, so sign up again (test data
  only).
- **Telegram's New message and the Remaining Screens (PR #162, 2026-11-16 2:44 pm Melbourne):**
  New message and New group as Telegram draws them, clearer plan and phase labels, and the
  remaining screens in the soft look. UI only, no reset.
- **Everything starts as a proposal (PR #160, 2026-11-16 12:21 am Melbourne, ADR 0059 stage
  A):** Create → Proposal is four steps (Basics, Tags, Location, Overview); the leading plan
  decides whether it becomes a project, a service or an event as it leaves its Plan phase, and
  an operations plan can switch requests on with no settings vote. **Project network reset**,
  and the seed node then started from empty data (its keystore had stopped answering), so
  **every account is gone: sign up again** (test data only).
- **Chats, profiles, sign-up and Settings in the soft look (PR #159, 2026-11-15 11:01 pm
  Melbourne, ADRs 0104, 0105):** a Personal / Public switch in Messages, rounded bubbles,
  word buttons on profiles, a boxless sign-up, Settings as rows that open small sheets. UI only.
- **Top bar with search and one capsule, the map's filters as one capsule, a calmer About
  (PR #157, 2026-11-15 9:10 pm Melbourne, ADR 0103).** UI only.
- **Feed tabs, channel-first feed rows and a week-strip activity phase (PR #156, 2026-11-15
  3:05 am Melbourne, ADR 0102):** Home / Global / Region tabs with one Feed filters sheet;
  rows lead with the type's glyph and the channel; the Activity phase has Upcoming / Past
  tabs, a week strip and day-grouped cards. Also fixes desktop sign-up ending with no name
  when the network is slow. UI and coordinator only, no reset.
- **The phone nav floats and feed cards are rows (PR #148, 2026-11-13 6:49 pm Melbourne,
  ADRs 0096 and 0097; the UX pass, `docs/plans/UX.md`):** the bottom nav is a floating blurred
  capsule with the current tab as a tinted pill; feed cards are Twitter-style rows with no
  type stripe, larger text and a spread row of bare actions (comments, votes, members,
  share). UI only, no reset.
- **The Platform channel, moderators and Deactivate account (PR #151, 2026-11-13 2:17 pm
  Melbourne, live 2:38 pm; ADRs 0095, 0088):** `/platform` is web's Platform channel (Join,
  its feed); the shield button or the rail's Moderators link opens web's moderator board
  (volunteer, withdraw, step down, yes/no votes; seats follow web's 66% rule with the quorum
  from a weekly active count). Settings → Account → Deactivate account closes the account for
  good. **Directory and project reset**: everyone signs up again (test data only).
- **Create flows match web's (PR #147, 2026-11-12 10:00 pm Melbourne):** each create flow's
  tag step has web's own layout (an event's "Channel tags" and "Add communities", a help
  request's "Primary tag type"), the Overview counts channels and communities, and "Still
  needed" uses web's field names. No reset.
- **Desktop apps can help the network (PR #145, 2026-11-12 2:21 pm Melbourne, ADR 0094;
  SEEDLESS step 3b):** Settings → Network → Help the network runs a bootstrap server (with its
  relay) inside the desktop app on a port you forward, and announces it in the directory.
  Every desktop saves the announced servers and tries them after Railway's at its next start,
  so people can still find each other if Railway's bootstrap goes. No reset (only the health
  coordinator changed).
- **The desktop app finds places by itself (PR #144, 2026-11-12 10:31 am Melbourne, ADR 0093;
  SEEDLESS step 5):** place search, naming "use my location" and the IP hint run on the
  device (the same code as the gateway's, now the `services/geo` crate), so the place picker
  works with no seed node. Browsers still use the gateway. No reset. Live place routes
  checked after the deploy.
- **Moving a website account to the desktop app (PR #142, 2026-11-12 5:26 am Melbourne,
  ADR 0092; SEEDLESS step 2):** when the desktop app's log-in brings your history over, the
  website stops hosting your account (no more running it in two places). Logging in on the
  website then says the account moved and offers **Use it here instead**. Signing out of the
  desktop warns while no other node holds your account yet. No reset. Live `retire.mjs` and
  `shell.mjs` passed.
- **The desktop app tries several bootstrap servers (PR #140, 2026-11-11 9:05 pm Melbourne,
  ADR 0091; SEEDLESS step 3):** at start it uses the first that answers, in order: the one you
  saved in Settings → Network (desktop only), Railway's, then Holochain's public test servers.
  Anyone can run a copy (`docs/RUN-A-BOOTSTRAP.md`). No reset.
- **The desktop app signs up and logs in with your 24 words (PR #137, 2026-11-11 7:17 am
  Melbourne, ADR 0090; SEEDLESS steps 1–2):** the Linux/Windows/macOS app runs its own node;
  your words are your account there too. CI builds it on all three systems and smoke-tests
  the real app on Linux (sign up, profile, sign out, log back in with the same key). The seed
  node's `/readyz` now lists its DNA hashes. A CI desktop's profile reaches the seed node in
  about a minute and comes back after logging in again. No reset.
- **Collective service requests and the new About page (PR #135, 2026-11-10 10:07 pm
  Melbourne, ADR 0089):** anyone can request a collective service; any member plans the
  request into an activity with the roles it needs (it goes ahead once they're filled) or
  declines it; members vote request settings on or off. The About page is rewritten (commons-
  based peer production, signals instead of prices, how decisions are made, the network).
  **The chat and project networks reset.** Live `collective-requests.mjs` and `shell.mjs`
  passed. Plan for running without the seed node: `docs/plans/SEEDLESS.md`.
- **Profile photos open full screen (PR #133, 2026-11-10 3:46 pm Melbourne):** tapping a
  profile photo opens it in the photo viewer, as on web. No reset. Live `accounts.mjs` passed.
- **The right rail's Help Requests (PR #132, 2026-11-10 11:54 am Melbourne):** your help
  requests, the ones you signed up for and open ones in your channels and communities, with
  web's preview and sign-up counts; the rail's History lists them under Help. No reset. Live
  `help-requests.mjs` and `rail.mjs` passed.
- **Link votes in the History tab (PR #131, 2026-11-10 9:55 am Melbourne):** a project's or
  event's History lists its link and sever votes as web's "Link decision" / "Sever link
  decision" cards; open ones can be voted from their sheet. No reset. Live `links.mjs` passed.
- **Software votes beyond the panel (PR #129, 2026-11-10 4:27 am Melbourne, ADR 0087):** the
  right rail lists pull request votes, merges to record, and merge capability and repository
  votes; Take part's vote sheet casts merge capability and repository votes; the History tab
  and Past activity list software decisions; authors get "Pull request approved". No reset.
  Live `software.mjs` and `rail.mjs` passed.
- **Software projects (PR #127, 2026-11-08 10:14 pm Melbourne, ADR 0086):** a software
  project's Activity phase shows web's panel (repository, mergers, in-progress pull requests)
  with Pull request and Repository ▾ beside Add activity: members submit pull requests and
  vote on them, a merger records the merge and members confirm it, and members vote on merge
  capability and repository replacements. **The project network reset.** Live `software.mjs`
  passed.
- **The Region feed and "show on map" (PR #125, 2026-11-08 6:11 pm Melbourne, ADR 0084/0085):**
  the feed's scope menu has Region (nearby items nearest first, upcoming project activities
  with their distance, radius, place search, an online list); the map's "Open as list" opens
  it; an activity's place and a project's Venue open the app's map. M6 (places and the map)
  is done. No network reset. Live `region.mjs` passed.
- **The map (PRs #123 and #124, 2026-11-08 3:55 pm Melbourne, ADR 0085):** the top bar's map
  button (and `/map`) opens web's map panel: Carto tiles, pins for projects, events, help
  requests and activities near your place, radius, time window and type filters, and the
  results list beside the map. It starts from your Regional default place. No network reset.
  Live `map.mjs` passed.
- **The Region feed on the seed node (PR #121, 2026-11-08 9:46 am Melbourne, ADR 0084):** the
  gateway answers web's Region feed (`/index/region`): projects, events and help requests near
  a point, nearest first with their distance, upcoming project activities, and online items
  when asked. The feed's Region scope and the map panel come next (M6 phase 5). No network
  reset. Live Region feed answered.
- **Activity markers and time windows (PR #119, 2026-11-07 11:53 pm Melbourne, ADR 0083):**
  map markers also pin scheduled activities (at their own place or their project's), show
  "Open spots" on collective services with unfilled activities, and keep to today / this week /
  this month or a date range. No network reset. Live markers answered with the window.
- **Map markers on the seed node (PR #118, 2026-11-07 7:51 pm Melbourne, ADR 0082):** the
  gateway answers web's map-markers query (`/index/map-markers`): projects, events and help
  requests with a picked place near a point, private spaces never included. The map panel
  that shows them comes later (M6 phase 5). No network reset. Live markers answered.
- **Place picker everywhere web has it, and Regional settings (PR #117, 2026-11-07 5:24 pm
  Melbourne, ADR 0080/0081):** proposing an edit, filing a plan and adding an activity search
  places too (activities with web's quick picks), and Settings → Regional sets a default
  location by search, device GPS or network, kept on the device. No network reset. Live
  `places.mjs` and `regional.mjs` passed.
- **Place search when creating (PR #116, 2026-11-07 3:28 pm Melbourne, ADR 0080):** web's
  location picker in the create flows for projects, events and help requests: type a place,
  pick a suggestion, and the record keeps its coordinates (approximate, as on web) for the
  coming map. No network reset. Live `places.mjs` passed.
- **Place search on the gateway (PR #114, 2026-11-07 11:08 am Melbourne, ADR 0079):** the
  seed node answers web's `/locations/search`, `/locations/reverse` and `/locations/ip-hint`
  (OpenStreetMap's Nominatim and ip-api.com, cached, limited per IP) for the coming location
  picker. No network reset. Live search, reverse and IP hint answered.
- **Places behind location labels (PR #112, 2026-11-07 1:59 am Melbourne, ADR 0078):** the
  first step of the map (M6). Projects, plans, edits and activities can store a place with
  coordinates next to their location label, checked by the network as web-backend checks
  locations. Nothing in the UI picks places yet (that comes with the location picker).
  **The project network was reset.** Live `projects.mjs` passed.
- **Availability and bookings on personal services (PR #109, 2026-11-06 8:16 pm Melbourne,
  ADR 0077):** as on web, a personal service's creator adds one-off slots and weekly hours;
  others see them on the calendar and agenda (Open / Taken / Yours) and request a slot with its
  time locked. Accepting a timed request books it (the slot shows as taken); once it ends, the
  person who asked checks in and rates it under Request history. The create flow asks for the
  request mode. **The project network was reset.** Live `bookings.mjs`,
  `service-requests.mjs` and `rail.mjs` passed.
- **Service requests on personal services (PR #107, 2026-11-06 3:35 pm Melbourne, ADR 0076):**
  as on web, anyone can ask a personal service for help from its Participation tab (Request
  service); the request opens a direct chat with the creator, who accepts or declines it (with
  a reason) from Requests, and the person asking can cancel. Both get notifications, the
  creator sees open requests in the right rail, and Request settings turn requests off or
  change their mode. **The project network and every chat were reset.** Live
  `service-requests.mjs` and `messages.mjs` passed.
- **Reports in direct and group chats (PR #105, 2026-11-06 9:55 am Melbourne, ADR 0075):** as
  on web, you can report a message in a direct or group chat from its menu and the other
  members vote; in a one-to-one chat the report itself removes the message. Declining an
  event or community invite is now kept on your account, not just in one browser. **Every chat
  and the inbox were reset.** Live `messages.mjs` (now with a DM report) passed.
- **Bot reviews and the Paused badge (PR #103, 2026-11-05 10:27 pm Melbourne, ADR 0074):**
  as on web, full members can mark an account as a possible bot from its profile; three marks
  open a public review where full members vote Real person or Bot, and an account found to be
  a bot is paused (read-only, votes no longer count) with web's Paused badge after its name.
  The standing chip opens the Trust sheet (Vouchers / Bot marks). **The directory network was
  reset: everyone signs up again.** Live `bot-reviews.mjs`, `follows.mjs` and
  `notifications.mjs` passed.
- **Remove organizer, and removed projects end for their members (PR #101, 2026-11-05 5:23 pm
  Melbourne, ADR 0073):** any organizer of a private event can remove a co-organizer from
  the members sheet (never the creator), as on web; a project removed by a report leaves its
  members' activity rail and they get web's "This project was removed after a … report."
  notification. No network reset. Live `private-events.mjs` and `rail.mjs` passed.
- **Event cards show when and where (PR #99, 2026-11-05 9:25 am Melbourne):** an event's
  feed card reads "<start> · <place>" from its leading plan, as on web; placeholder places
  such as "TBD" are left out. No network reset. Live `events.mjs` passed.
- **Event activities on the plan's days (PR #97, 2026-11-05 12:13 am Melbourne):** an
  event's calendar marks its leading plan's days; new activities stay on them and stop once
  the plan has ended. No network reset. Live `events.mjs` passed.
- **Home as on web, links in posts (PRs #95–96, 2026-11-04 evening Melbourne):** links and
  app paths in a post's body are clickable; Home shows your own posts, and "Following +
  popular" adds posts and threads by people you don't follow. No network reset. Live
  `threads.mjs` and `follows.mjs` passed.
- **Posts in Search, Share + and comment @mentions (PR #94, 2026-11-04 6:33 pm Melbourne):**
  Search has web's Posts filter; project and event pages have web's Share + (send to people,
  Create post, copy link; private events: Invite to event) and the recipient gets web's
  "… was shared with you." card (threads and posts too); thread and post comments offer
  web's @mention menu and link mentions to profiles. No network reset. Live `search.mjs`,
  `threads.mjs` and `projects.mjs` passed.
- **"Plan became leading" and hidden pages blur (PR #92, 2026-11-04 3:19 am Melbourne, ADR
  0072):** a plan's author can be told their plan took the lead (web's Settings switch, off
  by default); hidden items' pages blur their title (a thread's and post's body too) behind
  web's serious-harm notice with Reveal. No network reset. Live
  `reports.mjs` and `governance.mjs` passed (its last step after a test fix, see STATUS).
- **History tab (PR #90, 2026-11-03 5:42 pm Melbourne):** project and event pages list every
  decision (edits, updates, phase moves, returns, plans) under Active Decisions and
  Resolutions, as on web; a card opens its vote sheet. No network reset. Live
  `governance.mjs` passed.
- **Reports on comments and chat messages (PR #88, 2026-11-03 1:23 pm Melbourne, ADR 0071
  part b):** thread and post comments have web's ⋮; project, event and help request chats
  have Report / Vote to remove / Vote to keep in the bubble menu; removed ones read "Removed
  for …" and serious-harm ones hide behind a reveal. No network reset. Live
  `message-reports.mjs` and `chat.mjs` passed.
- **Reports, web's ⋮ menu (PR #86, 2026-11-03 3:14 am Melbourne, ADR 0071):** every card and
  the project, event, help request, thread and post pages have web's ⋮ with Copy link and
  Report (spam or serious harm); Full members vote No / Yes on the open report with web's
  thresholds; "Under review" / "Hidden" show beside the ⋮, hidden cards blur, removed items
  leave the feed. This reset the test network for projects, events, help requests, threads,
  posts, channels and communities. Live `reports.mjs` and `projects.mjs` passed.
- **Threads and posts (PR #84, 2026-11-01 12:13 am Melbourne, ADR 0070):** web's Post and
  Thread in the + menu; thread and post pages with nested comments, comment votes and web's
  sort; threads in the feed and Search, posts on profiles and Home's personal rows. This reset
  the test network for projects, events, help requests, channels and communities. Live
  `threads.mjs` passed (after the follow-up fix that queues the thread vote with comments).
- **Home scope and updates (PR #83, 2026-10-31 9:38 pm Melbourne):** Home lists the items
  tagged with the channels and communities you joined and your private communities' events,
  as on web. Project and event pages show the newest update on one line under the description,
  with web's Update button beside Edit. Live `closed-communities.mjs` and `governance.mjs`
  passed.
- **Private-community events (PR #82, 2026-10-31 6:47 pm Melbourne, ADR 0069):** web's
  "Private community" event audience: pick one of your private communities; its members see
  the event on the community's page and join without an invite. This reset the test network
  for projects, events, help requests, channels and communities. Live `closed-communities.mjs`
  passed.
- **Personal help-request card (PR #81, 2026-10-31 2:52 pm Melbourne):** help requests in the
  Home feed's personal rows and on profiles use web's personal help-request card (when, where,
  sign-ups). Live `help-requests.mjs` passed.
- **Help request Share menu (PR #80, 2026-10-31 12:11 pm Melbourne):** web's Share button on a
  help request: copy or share the link, or send it to people, who get it in a direct chat and
  as a "shared with you" notification. Live `help-requests.mjs` passed.
- **Search kinds (PR #79, 2026-10-31 1:53 am Melbourne):** web's Search finds channels and
  communities (your private ones too), events and help requests as well as projects and
  people, with web's filter and its icons. Live `search.mjs` passed.
- **Rejoining after a removal (PR #78, 2026-10-30 7:33 pm Melbourne):** someone removed from
  a channel or community who joins again (link, invite or Join) counts as a member at once.
  Live `closed-communities.mjs` passed.
- **Private communities (M5d d, PR #77, 2026-10-30 4:56 pm Melbourne):** web's Openness
  "Private" and Who decides when creating a community (its own network, never listed), the
  lock mark, web's invite panel (link, code, invite by name), "Private community" invites,
  and Who decides in Settings (organizers remove at once; members vote). Live
  `closed-communities.mjs` and `scope-settings.mjs` passed.
- **Scope settings and votes (PR #76, 2026-10-30 2:35 pm Melbourne):** channel and community
  pages have web's gear (Settings: propose a new description; Decisions: open and past votes)
  and web's Vote button while a decision waits for you. Live `scope-settings.mjs` passed.
- **Discover (PR #75, 2026-10-30 12:55 pm Melbourne):** the left rail's Discover button opens
  web's sheet of every channel and community (search, filter, member counts, "Joined"). Live
  `discover.mjs` passed.
- **Tag chips (PR #74, 2026-10-30 10:16 am Melbourne):** channel and community tags on cards
  show web's icons and open their page; "+N" opens web's sheet of every tag. Live
  `projects.mjs` passed.
- **Channels and communities (M5d a–c, ADR 0068, PR #71, 2026-10-29 8:34 pm Melbourne; the
  project network reset):** web's create-channel/community forms, channel and community pages
  with their tagged items, the create flows' scope step (primary channel, more channels and
  communities; web requires a channel tag), and members can vote someone out. Live `help-requests.mjs` and `projects.mjs` passed.
- **Seed-node memory sorted (PR #70, 2026-10-29 3:10 pm Melbourne; ADR 0066):** transparent
  huge pages off for the gateway. Live idle 498 MB at 10 min (was ~790–1000 MB); after a
  browser test run 645 MB (was 1112 MB).
- **Help requests (M5c, ADR 0067, PR #69, 2026-10-29 12:33 pm Melbourne; the project network
  reset):** web's create flow, the request page (roles with Sign up / Leave / Full, votes, chat)
  and its feed card. Live `help-requests.mjs` passed.
- **Event members sheet + allocator change (PR #68, 2026-10-29 10:31 am Melbourne):** private
  events' members sheet splits Organizers and Members, organizers promote members and invite
  people (web's EventMembersPanel); organizer-run events say "Edit event"/"Close event".
  The seed node's jemalloc now also serves C code (ADR 0066); `/readyz` shows `maps`. Live
  smoke: `private-events.mjs` passed. Live idle 781 MB at 10 min (was 941 MB after the last
  deploy), but ~300 MB of anonymous memory is still outside jemalloc (STATUS has the follow-up).
- **The commons (ADR 0065, PR #66, 2026-10-28; the project network reset):** public projects,
  events and their chats share one network instead of one each, so an unused project costs
  rows, not a running network; the seed node's index re-reads only projects with recent
  activity. Private events stay their own networks. Live after the deploy: 1 app / 3 cells idle
  (941 MB, 66 threads); two new accounts with a project and chat add only their own 6 cells.
- **Invite-only and organizer-run events (M5c part 2a, ADR 0061, PR #62, 2026-10-28; the
  project network reset):** web's create-event Audience, Who, Control and Plan steps; private
  events open at `/events/<seed>`, invites arrive under Invites (left rail count and an
  `evt-invite` notification) to accept or decline; organizer-run events start in Activity and
  only organizers change them. Seed-node fixes the same day: SQLite readers capped per
  database (ADR 0062), coordinator updates reach every hosted cell (ADR 0063), and the seed
  node restarts once after an upgrade so old code isn't kept in memory (ADR 0064).
- **The activity button's right rail (2026-10-27, PR #57):** web's panel with your upcoming
  activities, votes you still need to cast (Assess opens the vote), History (ended activities,
  roles you hold, votes you cast) and Cleared cards, plus the button's badge. Since PR #59
  it also lists link votes (opening the Links tab on the request), and a plan vote opens that
  plan's sheet.
- **Activities and roles (M5b, ADR 0056, merged 2026-10-26 17:50 UTC; the project network
  reset, so every test project starts again):** in a project's Activity phase, web's calendar
  with Add activity, the creation wizard, agenda rows, and each activity's sheet: take or leave
  a role, suggest someone, decline a suggestion, share. Past activity: participants check in
  Completed / Uncompleted and rate it 1–5. Notifications for new activities, role sign-ups and
  suggestions (Settings' Roles switch). Project chats take photos and files, and remember what
  you've read on every device.
- **Follows in the feed (ADR 0055):** web's Home / Global scope and audience menus; Home shows
  the projects of people you follow on web's personal cards (profiles use them too); @mention
  suggestions list people you follow first.
- **Follows and Feedback (M5a, ADR 0054, live 2026-10-25 ~20:00 UTC; the directory reset, so
  everyone signed up again):** follow people (Follow / Requested / Following), follower and
  following counts and lists, optional approval with requests in Settings and on your profile,
  follow notifications; web's Feedback page (bugs and suggestions, votes, trending), readable
  signed out.
- **Parity with web (2026-10-25, `docs/plans/PARITY.md`):** the phone More sheet, feed-card
  comment counts and "Latest:" lines, web's onboarding surface and About page, web's Search page
  (people and projects, also for guests), guest profiles and the profile feed.
- **Guests (ADR 0052):** signed out, people open project pages read-only (Details, Take part,
  Chat, Links); joining, supporting or sending shows web's "Sign in" notice.
- **@mentions (ADR 0047):** web's mention menu in every chat (project, direct, group), ranked by
  who is closest (this chat, then your other chats, then everyone); `@name` links to their
  profile, and the person mentioned gets a notification that opens the chat on that message.
  A path to one of the app's pages in a message (`/projects/…`) opens as a link, as on web.
- **Notifications (M4d, first part):** web's Notifications page and the bell's unread count:
  phase votes, phase changes and replies in project chats, worked out on each device from the
  projects it has opened; a card opens the chat or the Vote sheet (ADR 0046).
- **Messages (M4c):** web's Messages page. Message someone from their profile or start a direct
  or named group chat; chats list newest first with unread counts, and the send icon counts
  unread messages, as on web. The Public tab lists your
  projects' chats with their unread counts (ADR 0044); a project chat's member count opens its
  members. Group managers rename and add or remove
  people, anyone can leave; the chat menu pins, mutes or deletes a chat; messages can be edited
  and pinned (ADR 0045). Your messages in a direct chat show ✓ when sent and ✓✓ once read
  (ADR 0048). Direct and group chats take photos (shown in the chat, full screen on tap) and
  files up to 10 MB, as on web (ADR 0049; project chats not yet). A direct chat's phone button
  places a voice call with web's call screen (ring, mute, speaker, return pill); the two
  devices signal each other directly and the audio flows between them (ADR 0050). Each call
  leaves web's line in the chat: "Voice call · 4:12", "Call declined", "Missed call" (ADR 0051).
  Each chat is
  its own private network; invitations travel encrypted (ADR 0043).
- **Links (M3e):** web's Links tab. A member proposes a link to another project with a reason;
  each project votes on its own half and the link is active once both pass. Either side can
  vote to sever it (ADR 0042).
- **Project values (M3d):** in the Proposal phase members add what the project should achieve and
  rate each value 1–10 (web's value cards); values averaging 5+ become criteria every plan is
  rated on (ADR 0041).
- **Phase changes (M3c):** web's Phase ▾ menu in the Take part tab: advance, close, or return to an
  earlier planning phase, each with a reason that the vote sheet shows. Decisions that left
  members out of the count can be challenged for 48 h (rules only; no screen yet, ADR 0040).
- **Plans (M3b):** in a plan phase, members add a production, distribution, operations or access
  plan through web's plan wizard, rate it on web's criteria and vote on it; the leading approved
  plan lets the project move on (ADR 0039).
- **Project chat (M4a):** every project has a Chat tab with replies and author deletes, polled
  live (ADR 0038).
- **Governance (M3a):** members propose edits, updates and moving to the next phase; others vote in
  the Vote sheet (web's VoteDockControl); a decision applies once 66% of a quorum of members say
  yes. Every node checks the maths, and only full members' votes count (ADR 0033). Leaving the
  Proposal phase also needs 66% support among signals. Votes are final.
- **Usernames** follow web's rules (no spaces); the key tag tells same-named people apart.
- **Projects:** start one through the "+" menu (type → basics → location → tags → overview), and
  find it in the feed (Trending / Most recent, Today / This week / This month / All time) and in
  search. Join and leave, support or oppose, open the member list; the creator edits the charter
  (through proposals since M3). New members can start 2 projects a week; full members have no limit.
- Each project is its own network; the seed node's archivist keeps every project available and
  serves the feed (ADR 0030, 0031). Code-only releases no longer reset anything (ADR 0029).
- **The interface is `web/`'s**: app shell, onboarding, feed cards, project page, create flow,
  sheets, profile header with Vouch, settings (profile, devices, passkey, your key, sign out).
- **Identity (M1):** a 24-word recovery phrase *is* the account, optional passkeys, device pairing
  shown as one person, standing with founders (**thebestdamn**, **BigBird**), 2 vouches → Full.

Measured locally: a new project shows in another person's feed within one archivist round (≤15 s);
signup ≈ 7 s.

Known gaps:
- The M3e deploy (2026-10-20) changed the project DNA, so projects were reset again (people and
  profiles stay).
- Links to events come with events (M5), as do personal-service updates.
- Guests browse the feed and open project pages read-only (ADR 0052); feed cards
  don't show your own signal (see docs/plans/M2-projects.md#as-built-2026-10-19).
- A refused plan rating or vote isn't shown yet (STATUS.md, Known gaps).
- iOS phone nodes wait on an upstream Holochain keystore fix (ADR 0020/0021). Android builds.

