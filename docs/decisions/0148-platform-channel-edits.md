# 0148: The network edits the Platform channel's description, picture and cover

Status: accepted (owner, 2026-12-15: "can't edit the platform channel, picture background image,
description etc. Should be able to like other channels").

## Context
The Platform channel (ADR 0095) was fixed: web's description, no picture (it "keeps its globe",
ADR 0109), and since ADR 0129 it took one kind of proposal, a change of its pins.

## Decision
- The Platform takes edits of its **description, picture and cover** as well as its pins, by the
  vote it already has: anyone with Full standing may vote (ADR 0095, 0109), and following the
  channel lets someone propose. Its pencil opens the same Settings sheet as other channels, which
  says the whole network decides.
- Its **name** stays `platform` (tags use it) and it still has no tags or place. It is still
  created with web's description; passed edits change it from there.
- Rules: `platform_edits_only` replaces `platform_pins_only` in the project integrity zome, and
  `takes_art` lets the Platform have a picture and cover. **Reset** (project DNA), on the launch
  branch.

## Consequences
- The channel's look is the network's to decide, like its pins, rather than fixed in code.
