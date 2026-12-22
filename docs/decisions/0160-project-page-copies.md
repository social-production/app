# 0160: Project pages show their last copy at once; commons projects need a channel

Date: 2026-12-22. Status: accepted. UI only, no integrity change.

## Context
The owner said 14 seconds to open a project is far too long. Tracing with no background loops running, opening a project still took 7.5–9.5 s on the live seed. The page waits for `get_project` (2.5–5.5 s), `list_plans` (5–7.5 s) and, on a commons project, `asset_decisions` (about 7 s). Each read replays the project's governance on the seed: `list_plans` loads the roll twice and asks the directory for voters' standing.

The owner also noticed that the demo commons project ("Demo Northside Commons Inc. assets") is tagged to no channel or community. Every create flow requires one, but `openHoldingProject` passed `tags: []`, and the network itself (integrity) allows zero tags. The missing tag isn't why it's slow: it opens as fast as the tagged kitchen.

## Decision
- **Page copies.** Each project page this device has read is kept as one copy in localStorage (`stores/pageCopies.ts`, per person, newest 30, a week at most, wiped on sign-out). Opening a page shows its copy at once while the fresh read runs, and the fresh read replaces it (`features/projects/detail/pageCopy.ts`). A repeat visit went from 11 s to 1.4 s, including a full page load.
- **Commons projects need a channel.** "Open the commons management project" now asks for a channel as well as a place, using the create flow's channel step (lent by the route, since features don't import each other). The demo script picks the first channel.

## Still open
- **First visits.** These stay slow until the seed's reads are faster. Next step: profile `get_project`, `list_plans` and `asset_decisions` on a local seed, then make the governance replay cheaper or share it between them. That's a coordinator change, so no network reset.
- **Tags on the network.** The network still accepts an untagged public project. Making that a rule needs an integrity change, which means a reset.
