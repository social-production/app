# 0161: The open page goes first, and votes read each voter's standing once

Date: 2026-12-22. Status: accepted. Coordinator and UI only: no integrity change, so the DNA hashes and the network stay the same.

## Context
After ADR 0159 and 0160, a first visit to a project still took 14 s on live (the owner: "way too long"). I profiled on a local seed with demo data, adding timing points inside `list_plans`. Two causes stood out.

1. **Queueing behind background work.** With the background loops off, the same page took 7.5–9.5 s on live. With them on, it took 14 s: three loops each read 4 projects at a time, so up to about 70 calls competed with the page's own.
2. **Repeated directory calls inside every governance read.**
   - `decide::Standing` cached `full_standing_before` per (voter, moment), so it made about one call into the directory cell per vote, on each read (`get_project`, `list_proposals`, `list_plans`, `asset_decisions`, …).
   - Values were checked per importance vote, at each vote's own moment.
   - The directory's `active_among` loaded every active person on the network, with their bot reviews, to answer about a handful of members.

## Decision
- **Page first (`holo/priority.ts`):**
  - The bell, unread chats and the rail share one background gate of 3 projects at a time.
  - A project page's read runs `inForeground`, and no new background task starts until it's done, or for 15 s at most.
- **One standing read per person:**
  - The directory gains `identity::standing_histories(agents)`: each agent's deactivation time and bot-review paused spans. That's what `votes_at` reads.
  - `Standing` reads each person's history once, and the whole roll in one call when votes are replayed (`decide::passed`, `voters::snapshot`). It then answers any moment itself.
  - If the directory lacks the extern (an older coordinator), it falls back to the old per-moment call.
- **`active_among` reads only the asked agents** (`Window::load_for`). The network-wide count is unchanged.

## Result
Same local seed and demo data, project page opened as Dev Founder One with the background loops on:

| | Time to open the page |
|---|---|
| Before | 7–8.5 s |
| Server changes only | 6–6.5 s |
| Server and UI changes | 3.5–4 s |

Repeat visits show the saved copy (ADR 0160). The live figure is in STATUS.md after the deploy.

## Still open
`list_plans` is the slowest read left, at about 2.5 s on an idle local seed. Each plan's view takes about 0.5 s, and counting this week's voters takes about 1.3 s. That count only feeds the "a vote opened now would count N members" figure. It could come from a lighter call, or be cached per project per hour on the seed.

## Update, 23 Dec 2026: reads already started
Holding back only the next project left the ones under way running. Three background slots of three projects each, about six reads a project, had about 45 reads on the server when a page opened, all ahead of its own. A read that has been sent can't be taken back, so fewer are sent at a time:
- **Background reads take turns** (`inTurn` in `holo/priority.ts`): 8 at once between the bell, unread chats and the rail, and none starts while a page loads.
- **A read belongs to the background by its space.** Browsers have no way to know which task a call came from, so a background task names the space it is reading (`readingBehind`) and `callCell` matches each read's cell to it.
- **The open page's space never waits**, even for a read the bell asked for first.
- **More pages go first:** threads, posts, help requests, channels, communities and a chat you open, not only projects. The home feed doesn't hold the others back, because it reads spaces the bell may be on and would wait for itself.
- **Writes never wait.**

Measured on a local seed with ADR 0167's change, a founder in 14 new projects, opening one a second after Home. The seed was held to one processor to stand in for the crowded live host. Two rounds of three opens for each version, in both orders:

| | Title shown | Bell, chats and rail finished |
|---|---|---|
| Before | 1.3–3.4 s (medians 3.3 and 2.3) | 7.0–12.7 s |
| After | 0.8–1.3 s (medians 0.85 and 0.87) | 8.8–11.2 s |

With all four processors both versions took about 0.9 s: the change only shows when the server is busy.
