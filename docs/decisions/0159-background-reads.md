# 0159: Background loops share reads and go a few projects at a time

Date: 2026-12-21. Status: accepted. UI only, no integrity change.

## Context
The owner asked to find and fix the lag (21 Dec). With call timing on (`localStorage['sp-trace'] = '1'`, `holo/trace.ts`), a founder in 34 projects made 1,620 zome calls in 3 minutes on the live seed, about 9 a second. Three background loops each read every project you're in:
- the bell (6 reads a project, every 30 s);
- unread chats (3 a project, in the same round);
- the right rail (6 a project, every 60 s).

They often asked the same reads at the same moment. All of it queued on the hosted conductor, so the typical call waited 12.8 s and opening a project page took 48 s.

## Decision
- **Shared reads** (`holo/sharedReads.ts`, in `callCell`):
  - A listed read asked again while the first is in flight gets the same answer.
  - Project reads (`get_project`, `list_activities`, `list_proposals`, `list_plans`, `moderation`, `asset_decisions`, `link_sides`, `software`, `plan_lead_changes`) are reused for 10 s.
  - Chat reads (`list_messages`, `read_at`) are only shared while in flight, so chat stays live.
  - Any other call on the cell (a write, or an unlisted read) forgets what was kept for it, so your own changes show at once. Sign-out forgets everything.
- **A few at a time** (`domain/fewAtATime.ts`): the bell, unread chats and the rail read at most 4 projects at once each, so the page you open isn't stuck behind hundreds of background reads.
- **Slower rounds:** the bell refreshes every minute (other people's apps already push notices, ADR 0108). The rail refreshes every 3 minutes and at once when it opens; it shows its saved copy meanwhile (ADR 0155).

## Result (same account, same live seed, same 3 minutes)
- Median call time went from 12.8 s to 1.1 s.
- Calls went from 1,620 to 1,144.
- Opening a project page during the first rounds went from 48 s to 14 s.

## Still open
A 1 s median for a read on the seed's own conductor is still slow. The seed's logs (Railway, the owner's machine) should show whether the conductor, its database or the network is the wait.
