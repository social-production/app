# Speed, and pages that show whole (owner, 29 Dec 2026)

**What the owner asked for:** "the whole page should load before anything displays … I don't like half a job and
glitch fixing later. Should be some sort of animation so people know the content is loading." The drawing is
`docs/mockups/page-loading.png`, A: the logo pulsing with three dots, the bars staying. A page waits 20 seconds at
most for a part that can't be reached, "but we really need to fix this so we aren't hitting [the] limit all the time".

**Goal:** a page opened for the first time is complete in under 2 seconds on an ordinary phone in the US,
where most early users will be, and stays usable from far away; one seen before, at once.

## Measured on live, 29 Dec ~10 pm Melbourne
A new account in few spaces, a fast computer in the US, `main` with #615. From the address being opened to the
last answer the page needed. "Far" adds 200 ms to each question, about what the other side of the world costs.

| | Near the server | Far |
|---|---|---|
| Project | 2.0 s | 3.4 s |
| Thread | 1.3 s | 2.3 s |
| Notifications | 1.3 s | 1.8 s |
| Messages | 1.0 s | 2.0 s |
| Feed with its pictures | 2.5 s | 3.6 s |

- One answer takes the server about 150 to 200 ms (a project's own up to 0.9 s). The minutes of 21 and 22 Dec are not there now.
- The server answers from the US (`x-railway-edge: ord1` is only the nearest door; the service's own region is in Railway's settings).
- A project page asks 26 things; about 8 are for the page. The rest (chats, calendar, bell, reports) go at the same moment.
- **Not measured yet:** an account in 30 or more spaces like the owner's, on a slowed phone. That is where the long waits were.

## Step A: an account in 30+ spaces, 29 Dec (agent 1's figures)
Local seed, optimised gateway, main 757babb6, 390 px, CPU 4x slower, 50 ms round trip. Until the page is complete.
Two runs each on a busy machine, so rough. The small account, the 200 ms run and notifications are still to come.

| | Started on the page | Calls before it was complete | Tapped from the feed |
|---|---|---|---|
| Project | 6.9 / 7.1 s | 189 / 177 | 5.5 s |
| Thread | 7.0 / 6.8 s | 162 / 193 | 5.2 s |
| Profile | 6.5 / 6.2 s | 149 / 152 | 0.5 to 0.8 s |
| Messages | 6.3 / 18.1 s | 144 / 630 | 8.6 / 1.1 s |
| Feed | 3.8 / 3.5 s | 94 / 86 | |
| Links | 3.3 / 3.5 s | 52 / 56 | 1.2 to 1.8 s |
| Chat | 2.8 / 2.7 s | 56 / 56 | 1.1 s |
| Post | 2.4 / 2.5 s | 31 / 27 | 0.6 s |

Main cause: the bell, unread counts, activity rail and loans start with the page. A project's text is there at about
2.4 s, its names and faces at 6 to 7 s. The first call leaves at 1.4 to 1.7 s: that part is the app starting.

## `claude/whole-pages`, 30 Dec, 2 am Melbourne: early figures, one run each
First opening, main then new: project 7.0 / 2.6 s, thread 6.9 / 2.3, profile 6.4 / 2.3, feed 3.7 / 2.8, links 3.4 / 2.7,
post 2.5 / 2.1, chat 2.8 / 3.0, messages 6.3 (18.1 once) / 4.6, notifications not measured / 4.2.
Tapped inside the app: project 5.5 / 1.2, thread 5.2 / 0.7. DNA hashes are the same as main (agent 1).

**Lead's review.** The Holochain change (`source_chain_records` reads only the kinds asked for) gives the same records as
upstream's filter; a test over both is asked for. Sent back: going back before the next page has shown leaves half a page
and stops the background work (confirmed with a test); a left tab's 20 s timer; answers arriving after sign-out; what
counts as public. Then: final table, older browser tests, Android and desktop.

## Final figures, `claude/whole-pages` 7a6b99d4, 30 Dec (agent 1; ADR 0205 has how)
Account in 42 spaces, 390 px, CPU 4x slower, 50 ms line, five runs each in turn, median (worst), until nothing changes:

| Page | First opening, main | New | Tapped 9 s after start, main | New |
|---|---|---|---|---|
| Feed | 8.9 (19.7) | 2.5 (2.7) | | |
| Project | 3.0 (4.3) | 2.3 (2.5) | 1.1 | 1.3 |
| Links | 4.3 (4.4) | 2.5 (2.7) | 1.7 | 1.5 |
| Post | 2.6 (3.3) | 2.2 (2.3) | 1.1 | 1.0 |
| Thread | 2.7 (2.8) | 2.2 (2.5) | 0.9 | 0.9 |
| Messages | 3.8 (5.2) | 2.3 (2.6) | 1.0 | 0.3 |
| Chat | 4.1 (4.5) | 2.8 (3.2) | 1.4 | 0.9 |
| Notifications | 17.1 (20.3) | 6.1 (6.5) | 32.9 | 5.2 |
| Profile | 2.7 (3.1) | 2.5 (2.6) | 1.2 | 1.0 |

Seen before, after a restart (one run): 0.7 to 1.3 s; a chat 1.3 to 1.8 s. The earlier tables counted single runs and
other moments, so don't compare them with this one. The last commit came after these runs.
**Misses 2 s:** every first opening from closed, and notifications the first time. Next, after the merge: less code at the
start (about 1 s passes before the first question), one question per page, a notifications summary kept on the server.
**Review:** the four faults sent back are fixed and read right. Open: `my_blocks` is written to the device unencrypted
until sign-out (the owner agreed, 30 Dec). `changed_votes` (2 of 3 tests) and `vote_speed` not run: run them before the merge.

## Notifications (`claude/notifications-speed`, 31 Dec; ADR 0210)
The version live since 31 Dec against this branch, in turn, each with a fresh server and its own site; an account in 64 spaces, 390 px, CPU 4x
slower, 50 ms line, three runs each, median (worst). The browser and the server share one machine.

| Page | First opening, live | New | Tapped 9 s after start, live | New |
|---|---|---|---|---|
| **Notifications** | 5.3 (5.8) | 4.2 (5.3) | 3.8 (4.4) | 2.6 (3.6) |
| Project | 3.0 (3.2) | 2.7 (2.9) | 1.5 (1.9) | 1.1 (1.1) |
| Messages | 2.4 (2.4) | 2.1 (2.2) | 0.3 | 0.4 |
| Post | 2.0 (2.5) | 2.2 (2.4) | 1.2 | 1.0 |
| Chat | 3.0 (3.1) | 2.8 (3.3) | 0.9 | 1.0 |
| Feed | 2.8 (3.0) | 2.9 (3.0) | | |

Only notifications and the tapped project differ by more than the runs do. All of the bell's reads for the 64 spaces: 1.6 to 1.0 s, and 5.4 to 3.3 s
of the server's work. **Notifications still miss 2 s.** Reading the newest first saves nothing here: the lab's data was all written within
30 hours and this account has only 20 cards, so every space is read. Next: a summary the server keeps ready, so that the page asks one
question; the names and vote notices in the same answer (three questions one after the other now, about 0.3 s).

## Reopened from closed (`claude/notifications-summary`, 31 Dec)
The tables above empty the device before each run, so they are a **first opening ever**. Somebody who comes back has the last list and public pages
on the device. Same account, line and CPU; from the start of the page until all of it shows, in ms, one run of three or more reopenings each:

| Notifications | Feed | Messages | Post, thread | Project | Chat |
|---|---|---|---|---|---|
| 1180 to 1400 | 1530 to 1780 | 1640 to 1760 | 2000 to 2170 | 1610 to 1910 (2200 to 2770 in a noisier run) | 2360, now 2000 |

Notifications tapped after 1.5 s or more on the feed: about 350, as the bell has read them by then. **So no summary on the server:** it would help only
the first opening on a device (about 3.3 to 4.1 s). A project is all the phone's own work by now (building the page), not the server.

**Chat:** marking it read made it read every other chat before it showed, and its messages were asked for only once its summary was here. Median of
15 reopenings each, in turn: 2360 before, 2000 after; one of the three rounds went the other way, so call it 0.3 to 0.4 s.

## First openings, small account beside big (`main` with #664, 31 Dec)
The kept data emptied before each run (the person is signed in and the site's files are in the browser's cache); CPU 4x slower, 50 ms line, 390 px;
browser and server on one machine. Until all of the page shows, in ms, median of three:

| Account | Feed | Project | Messages | Notifications | Links | Post | Thread | Chat | Profile |
|---|---|---|---|---|---|---|---|---|---|
| In few spaces | 1976 | 2007 | 1568 | 1732 (it has no cards) | 2014 | | | | |
| In 64 spaces | 2265 | 2137 | 1816 | **3722** | 2491 | 1812 | 1940 | 1929 | 2018 |

About 0.9 s of each is the app starting, before its first question. Notifications with 64 spaces reads them in two rounds (24, then 40), because
the lab's data is all fresh and the account has few cards; the second round is 0.9 s of the server's work. It happens once per device.

## Order of work
1. Measure an account in many spaces first, complete pages only (`speedlab`-style, local seed with an optimised build).
2. The page's own questions go first; everything in the background waits until the page is complete.
3. Fewer questions one after the other: whatever can be asked at once is, and names and pictures come with the first answer where the server can add them (coordinator or gateway only: no reset).
4. Read ahead: the pages of the cards on screen are read quietly once the feed is complete, so opening one is immediate.
5. The gate: one loading animation, then the whole page, names included; at most 20 seconds. No partial pages, no grey name bars.

**The server stays in the US** (owner, 29 Dec: a global platform, most early users US based; members' own computers serve
people elsewhere later). So distance is met by asking fewer questions one after the other (3), and by reading ahead (4).
Measure both near (50 ms) and far (200 ms).
