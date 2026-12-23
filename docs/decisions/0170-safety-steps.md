# 0170. Safety steps on activities, ticked before joining

Status: **accepted** (2026-12-23; the owner approved the drawing `docs/mockups/keep-safe-start-easy.html`, then asked for it before the launch: "it should all be done now"). It changes the project DNA's hash, so all three networks move to `launch-3` together and the seed carries accounts and content across (ADR 0131).

## Context
Some activities need boots, a hard hat, training or a licence. An organiser could only write that in the note, and nobody had to read it before joining.

## Decision
- **One optional switch** on "Who's needed?": off by default, so a basketball game never meets it. On, the organiser picks from seven needs (boots, gloves, hard hat, eye protection, licence or ticket, training first, adults only), names the licence, and can add their own words.
- **Stored on the activity** as `safety: Option<Safety>` (`needs` as fixed names, so each reader sees them in their language; `ticket`; `other`). Rules are in `sp_activity::safety`. An activity without safety steps has the bytes it always had.
- **You have to tick to join.** The owner confirmed this on 23 December 2026. The tick is one byte at the end of the `Assignments` link's tag. Integrity refuses a role without it when the activity has safety steps, and with it when it has none, so the record shows who ticked and an altered app can't skip it.
- **Shown to everyone** on the activity, before they decide.

## Consequences
- The app can't check that a licence is real or that boots are worn. The organiser still should, and the wizard says they are responsible for the safety laws where they are.
- Safety steps are fixed when the activity is made, like its roles.
- A help request's activity and a booked service don't offer them.
