# 0163: Many projects' reads in one call, and coordinators reach sleeping accounts

Date: 2026-12-22. Status: accepted. Coordinator, gateway and UI only: no integrity change, so no reset.

## Context
- **Too many calls.** A trace of one signed-in person on live (Demo Founder Ann, 22 Dec) counted about 1,600 zome calls in 3.7 minutes. Almost all came from the bell, unread chats and the right rail, which read every project the person is in, about eight reads each.
- **Why each call costs.** Each call pays a Melbourne↔San Francisco round trip (about 290 ms). Each one also writes a nonce to the conductor's single database, and those writes queue up under load (ADR 0162).
- **A deploy bug, found on the way.** `update_coordinators` gave each account's cells the new coordinators one by one. An account asleep at the time (ADR 0149) has no running cells, so its update failed with `CellMissing`. The `?` then stopped the update for every account after it. Waking an account didn't refresh its coordinators either. So after a deploy, many accounts could keep running the old coordinator code.

## Decision
- **`project.glance({ spaces, reads })`** in the commons cell runs up to 8 spaces' reads: the spaces in turn, each space's reads together. It calls the cell's own zomes, each scoped to the space, and returns each answer's encoded bytes.
  - Only the listed reads may run: `get_project`, `moderation`, `list_messages`, `read_at`, `list_activities`, `list_proposals`, `asset_decisions`, `list_plans`, `link_sides`, `plan_lead_changes` and `software`. So a glance can never write.
- **The UI glances first (`holo/glance.ts`).** The bell, unread chats and rail call `glanceEach`: 3 projects per call, then those projects' own reads, through the background gate (ADR 0161).
  - Each answer is primed into the shared-read cache (`primer`, kept 10 s; a live read like `list_messages` is used only once). The services' own reads then find it without a call. If you write something while a glance is out, its answers are dropped, so your own change still shows at once.
  - Private spaces (their own clones), guests and a server without `glance` read as before.
- **Gateway:**
  - `update_coordinators` updates running accounts only, and logs a failing account and carries on.
  - `wake` refreshes the woken account's coordinators before it is used.

## Result
Local seed with demo data, Dev Founder One, 3 minutes on Home: 252 calls before, 102 after, with an earlier version that glanced everything first. The final version glances per batch and leaves no per-project read on Home. The live figures are in STATUS.md.

## Consequences
- A person in N projects makes about N/3 glance calls per refresh instead of about 6N reads.
- A glance saves round trips and socket traffic, not server work. Each read inside it still runs its zome code and still writes its nonce (`verify_nonce` runs for inner calls too), so ADR 0162's queue matters as much as before.
- Within a glance, one space's reads run side by side (the host's `call` takes a list) and the spaces run in turn. The first version (PR #573) ran every read in turn: on live one glance took 30 s, and pages opened meanwhile slowed to 5–10 s.
- Waking an account now also sends its cells the coordinator bundle, as signing in already did (`ensure_hosted`).
