# Real device tests, 1 January 2027

Tested on a real computer and a real phone against the live site, 1 Jan 2027, about 3:00 to 4:35 pm Melbourne time. Nothing was fixed or changed in the code.

| | |
|---|---|
| Computer | Linux (Fedora 45, KDE), 1920x1080, no microphone. Computer app **0.1.476** (AppImage) |
| Phone | Samsung SM-S942B, Android 17. Android app **0.1.178, updated to 0.1.197** |
| Website | version 1798687495299 |
| Network | The computer was on the phone's own hotspot, except for the two-network calls at 4:20 pm: the computer on another phone's hotspot, this phone on its own mobile data |

**Read this before the call results.** Calls marked "same hotspot" shared one connection; calls marked "two networks" did not. Sound was measured (packets and sound level). One two-network call was also listened to: the owner heard the test beeps on the phone, after about 8 s. The phone was driven over a cable, not by hand.

## Failures, worst first

| # | What | Where |
|---|---|---|
| 1 | The computer app can't make or receive calls | Computer |
| 2 | The feed gets stuck loading after you leave it and come back | Phone and computer |
| 3 | The first starts after the update showed no feed within 12 s (3 of 8 starts) | Computer |
| 4 | Pulling down on the calendar page does not reload | Phone |
| 5 | Back from a project's map skips the project | Phone |
| 6 | A signed-in person sees "Sign in / Sign up" for the first seconds | Computer |
| 7 | Start takes about 4.5 s; the goal is 3 s | Computer |
| 8 | Between two networks, a call is silent for its first 8 to 9 s | Website and phone |
| 9 | "Show calls on the lock screen" still says Off after it was turned on | Phone |

### 1. The computer app can't make or receive calls
- **Calling out:** open a chat in the computer app and press Call. It says "Microphone unavailable. Allow microphone access to call." and the phone never rings. This computer has no microphone, so it was repeated with a temporary test microphone: same result. The app's log says the GStreamer parts `appsink`, `appsrc` and `autoaudiosink` were not found, and the app does not bring them along.
- **Being called:** call that account from the phone. The computer never rings, the phone says "No answer", and the computer gets "Missed call". The log says "Received direct signal with no matching capability grant".
- **Not known:** whether a new account can be called. Only one account was tried, made on 24 December and carried over by the update.

![Microphone unavailable](real-device-tests/computer-call-microphone.jpg)

### 2. The feed gets stuck loading
1. Open the app and let the feed load.
2. Go to Messages, then press Home.
3. Tap Global, Home or Region.

It loads for about 7 s and then shows the old tab's feed. It stays that way until the app is fully restarted. The tabs work on a fresh start.

![Feed stuck](real-device-tests/feed-stuck.jpg)

### 3. No feed on some starts
Starts 1 to 3 of the timed series showed no feed within 12 s. They came after two earlier opens following the update, and right after the feed layout was changed. Starts 4 to 8 were normal. The cause is unknown, it did not come back, and whether the computer was busy was not measured.

### 4. Pulling down on the calendar does not reload
Open activity > Open calendar, then pull down on the month. The page stretches but nothing reloads (2 of 2). The same swipe on Notifications does reload. Both pulls began on the month grid; starting elsewhere on the page was not tried. A possible cause, from reading the code only: `mayPull` in `pullGesture.ts` refuses a pull that begins on something with its own swipe, and the month may count as that.

![Calendar above, notifications below](real-device-tests/calendar-pull.jpg)

The top two rows are the calendar. Notifications is cut off this picture.

### 5. Back from a project's map skips the project
Open a person's profile, open a project from it, open its map, press the phone's Back. It goes to the profile, not the project (2 of 2).

![Map, then after Back](real-device-tests/back-from-map.jpg)

### 6. "Sign in / Sign up" while signed in
Start the computer app while signed in and look at the top right. It still said "Sign in / Sign up" at about 6 s, and the signed-in menu (settings wheel) was there by about 8.8 s.

![At 6 s and at 8.8 s](real-device-tests/start-sign-in.jpg)

### 7. Start time on the computer
Closed to feed: 4.66, 4.46, about 4.5 and 4.54 s. Start 8 was about 4.1 s, judged by the picture changing only.

### 8. Silence at the start of a call between two networks
Put the two devices on different connections, call, and answer. The call timer starts after about 1 s, but the first sound arrives when it shows 7 to 8 s (once in each direction). On one shared hotspot it took about 1 s, and 4 to 6 s the other way. Both calls ended up going through a relay at both ends, with a round trip of about 0.38 s, so people would notice a delay when talking.

### 9. "Show calls on the lock screen" still says Off
Settings > Notifications > "Show calls on the lock screen", allow it on Android's page, and go back. Android has saved it, but the row still says Off. Leaving the app and coming back does not help; a full restart does (the row then disappears, as it should). From reading the code only: `PushSettings.svelte` asks again on the window's `focus` event, which may not fire in the Android app.

## Every step

### Part 1: fake data

| Step | Result | What I saw |
|---|---|---|
| Files are there | Pass | All three files, with `manager`, `giftsIn` and `paid` |
| Ladder, compost and pumpkins | Pass | Already on the live site: pumpkins and compost Agreed, ladder Out |
| Wheelbarrow and seedlings | Pass | Already on the live site: seedlings Agreed, wheelbarrow Booked |
| Run the script | Not run | It finished on 28 December. Running it again would ask for everything twice |

Odd: signed out, the project that manages these things still lists them under "Needs attention 6 / Vote".

### Part 2: computer app

| Step | Result | What I saw |
|---|---|---|
| Install, opens, still signed in | Pass | The account's name was gone ("Unnamed"). The file was put in place by hand, so the app's own updater was not tried |
| Closed to feed, goal 3 s | **Fail** | See 3 and 7 |
| Columns, width, plain or cards | Pass | Nothing stretched, and the choice was kept after a restart |
| Notifications, messages, calendar panel | Pass | About 0.5 s each, whole, with names |
| Project, post, profile | Pass | 1.2, 1.3 and 1.0 s, whole, with names. "Someone" never showed |
| Open a new chat | Slow | About 30 s the first time. No Call button until the first message is sent |
| Light and dark, language, in the app | Pass | Dark, and Arabic (mirrored) |
| Light and dark, language, website signed out | Pass | Dark at phone and computer width; Arabic at phone width. Kept after a reload |

### Part 3: phone

| Step | Result | What I saw |
|---|---|---|
| Update the app | Pass | Still signed in |
| Closed to feed | Pass | 2.0 s, 3 of 3. The "+" arrives about 3.5 s later and moves the other buttons |
| Feed tabs | **Fail** | See 2 |
| Directions, "Your map app" | Pass | Opened at Footscray Market |
| Directions, Google Maps | Pass | Right place, but named after a shop next door, because only coordinates are sent |
| Back from the map | **Fail** | See 5 |
| Chat in a project | Pass | Fills the whole screen |
| Pull down: feed, project, messages, notifications | Pass | The feed took about 3.1 s. One notifications reload was still spinning after 5 s |
| Pull down: calendar page | **Fail** | See 4 |
| No reload in the map, side panel, sideways swipe | Pass | |
| No reload in a pop-up | Pass | The filter pop-up only, judged from one picture |
| Browser, signed out: vote, Join, comment | Pass | Each says "Sign in to take part". Tried in Chrome's Incognito |
| Back to the same place after signing in | Pass | Logged in from the comment prompt and landed in the same chat. Not repeated from vote or Join |

### Part 4: calls

| Step | Result | What I saw |
|---|---|---|
| Same hotspot: computer app to phone | **Fail** | See 1 |
| Same hotspot: phone to computer app | **Fail** | See 1 |
| Same hotspot: website on the computer to phone | Pass | Rang after 4.3 s. Sound both ways about 1 s after answering |
| Same hotspot: phone to website on the computer | Pass | Sound both ways after about 4 to 6 s |
| Two networks: website on the computer to phone | Pass, slow sound | Rang after 2.3 s. Sound both ways 8 s after the call was answered, then none lost in the 17 s watched. See 8 |
| Two networks: phone to website on the computer | Pass, slow sound | Rang after about 4 s. Sound both ways after about 9 s. See 8 |
| Two networks: with the computer app | Not tried | It can't call at all, see 1 |
| "Only call directly" on, same hotspot | Pass | The call connected |
| "Only call directly" on, two networks | Pass | No sound, as expected. After about 15 s the phone said "No audio: your networks can't reach each other" and "'Only call directly' is on in Settings." The switch is off again |
| App closed: message | Pass | Notification after 2.4 s. An earlier first message said only "New message" |
| App closed: call | Pass | Notification after 1.4 s, then a banner with Decline and Answer. Answering from it connected, with sound both ways |
| App closed: ringing sound | Pass | The phone started its ringtone player; nobody was there to hear it |
| App closed, screen off and locked: call | Pass | Notification after 1.6 s and the ringtone player started within 4 s. The screen stayed dim with a small "Incoming call" message, which is what the app says happens while "Show calls on the lock screen" is off. It was off on this phone |
| The same with "Show calls on the lock screen" on | Pass | The locked phone lit up with the full call screen about 3 s after calling, and the call could be accepted from there. That call ended after 7 s, before any sound; who or what ended it is not known. The next call worked, and the owner heard it |

Hanging up on the phone took about 2 s and about 7 s to show on the website in two earlier calls.

![Ringing with the app closed](real-device-tests/phone-ringing.jpg)

### Part 5: pass calls on

Not tried. There is only a phone hotspot, and no router to open a port on.

## Small things
- Computer: "Find channels and communities" is cut off in the side search, and the side column has a sideways scrollbar.
- Computer: "Coming…" is cut off in My activity.
- Computer: in a chat with the window maximised (1920x1006), the whole page scrolls a little and the message box is partly cut off at the bottom. The owner noticed it too. To see it: maximise the app, then open any chat. [Picture](real-device-tests/chat-bar-cut-off.jpg)
- Computer: the microphone box says "Your phone will ask next".
- Computer: Settings says the font is Roboto, but the text looks like another font.
- Dark mode: the page behind a pop-up turns lighter grey instead of darker.
- Website: in the call without sound, the person on the other side saw a line of technical codes ("> host-hidden 2 srflx6 1 ...") and was not told that the other person's switch was the reason.
- Phone: search had not found a newly named account after 2 to 3 minutes.
- Phone: a new chat took over 17 s to show in the open Messages list.

## Test content left on the live site
The account `desk-test-jan1`, two test chats and several test calls.
