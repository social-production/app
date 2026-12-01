# 0130. The Network software is founded prebuilt, in Activity

Status: **accepted** (2026-12-01). The owner on 1 Dec: the Network software "should be in
activity phase with prebuilt plan and values etc, it should not really be custom other than it
is built auto". Asked how, they chose "Prebuilt at founding".

## Context
- ADR 0126 made the Network software a fixed collective software service, founded by the first
  founder whose app opens #platform. It stayed in its Proposal phase. Its votes are #platform's
  (anyone with Full standing, sized by the weekly active count, ADR 0109), so its founder can't
  vote it through Plan to Activity alone.
- Values are asked only in the Proposal phase; an operations plan only in the Plan phase, and
  it passes by vote.

## Decision
1. **The founder's app builds it.** Right after founding, it adds three values ("Open
   source", "Reviewed changes", "Updates everyone can trust") while it's in Proposal, then files
   an operations (`Organisation`) plan at the network's repository.
2. **That plan passes at once.** Integrity (`space::founding_plan`) accepts a vote-less Outcome
   for an `Organisation` plan on the Network software that its founder files within
   `sp_scope::NETWORK_SOFTWARE_FOUNDING_MICROS` (an hour) of founding and closes themselves.
   The coordinator lets it skip the Plan-phase check (`founding::filing`), decides it on filing,
   and `decide::passed` counts it.
3. **It's in Activity from then on.** `apply::fold` puts the Network software in phase 5
   (Activity) once an operations plan of it has passed while it was still in Proposal.
   Everything after is ordinary: repository moves, pull requests and merges by #platform's
   votes, moderators merging (ADR 0095, 0126).

## Consequences
- Part of the ADR 0129 projects reset.
- Only the Network software's founder, in its first hour, skips votes, and only for its first
  operations plan. Anyone else's plan there is refused outside the Plan phase, as everywhere.
