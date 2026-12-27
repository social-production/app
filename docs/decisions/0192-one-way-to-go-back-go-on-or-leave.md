# 0192. One way to go back, go on or leave

Status: accepted (owner, 24 Dec 2026, option A and the word "Next"). UI only, no reset. Plan:
[`STEP_BUTTONS.md`](../plans/STEP_BUTTONS.md), drawings `docs/mockups/step-buttons.html`. Follows
[0190](0190-one-way-to-say-yes-or-no.md) and changes what it said about a sheet's ×.

## Context
Steps said Next, Continue, Done or an arrow without a word. A sheet's × sat at the bottom beside its
buttons, sometimes with a Cancel that did the same (hidden by comparing its English word, so other
languages showed both). Only create flows asked before throwing away what someone typed, and only when
the current step had text in it.

## Decision
- **One row, one stylesheet.** `overlay/StepButtons.svelte` and every sheet's `.sheet-actions` share
  `ux/stepbuttons.css`: Back on the left, outlined and smaller; the main action on the right, filled; a 10 px
  gap; at least 48 px high on phones, 44 px on a computer. Arabic mirrors it. The first step has no Back.
- **"Next" while a step follows; the last button says what happens.** Not Next, Done or Submit alone.
- **The × at the top is the only way out** of a sheet: on the left on phones with the title in the middle,
  in the right corner on a computer. Cancel stays only where there is no × (a holding body's
  insurance and payment lines, "How much did they take?", waiting to be signed in).
- **Leaving with something typed asks** "Leave without finishing?": Discard, then Keep writing, filled
  and focused. `actions/leaveGuard.svelte.ts` watches the text fields inside the sheet, so every
  sheet has it without doing anything. A field counts when its words differ from before; searches,
  switches and choices don't. The ×, a tap beside the sheet, Escape and the browser's back all ask. A sheet
  that knows better passes `unsaved`; one with steps passes `steps`, so earlier steps count.
- **A sheet that is only read** has one plain Close on phones, and the × alone on a computer.
- **Voting on several things:** going on without answering sits at the top beside the headline, so the
  bottom holds only No and Yes. A plan's Back is a word, not an arrow.

## Consequences
- The joined docks of 17, 18 and 23 November are gone (`sheetdock.css` too). A project page's own dock stays.
- New sheets need no way out of their own: no Cancel, no Done that only closes.
- Escape closes the layer on top only; it used to close every open one.
- On an iPhone the keyboard covers the page, so `actions/aboveKeyboard.ts` lifts sheets above it.
- `tests/e2e/steps.mjs` walks through the flows and fails on a Cancel beside a ×, on "Continue" and on a
  button on the wrong side.
