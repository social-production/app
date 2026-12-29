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

## Order of work
1. Measure an account in many spaces first, complete pages only (`speedlab`-style, local seed with an optimised build).
2. The page's own questions go first; everything in the background waits until the page is complete.
3. Fewer questions one after the other: whatever can be asked at once is, and names and pictures come with the first answer where the server can add them (coordinator or gateway only: no reset).
4. Read ahead: the pages of the cards on screen are read quietly once the feed is complete, so opening one is immediate.
5. The gate: one loading animation, then the whole page, names included; at most 20 seconds. No partial pages, no grey name bars.

**The server stays in the US** (owner, 29 Dec: a global platform, most early users US based; members' own computers serve
people elsewhere later). So distance is met by asking fewer questions one after the other (3), and by reading ahead (4).
Measure both near (50 ms) and far (200 ms).
