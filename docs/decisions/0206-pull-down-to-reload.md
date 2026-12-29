# 0206. Pull down to reload

Status: accepted (owner, 29 December 2026, from the drawing "7-pull-to-reload")

## Context

On a phone people pull a page down to see what is new. The app did nothing, or in a browser the
browser loaded the whole app again, which takes much longer than reading one page.

## Decision

- **Pulling down at the very top reads the page again**, not the app: a round arrow comes down with
  the page, turns green when letting go reloads, then spins until the page has its answer.
- **It really asks again.** A page opens from answers the device kept (ADR 0205); a pull uses none of
  them. Everything the page asked for as it opened, its open tab included, is asked again
  (`pageReads.ts`, `askPageAgain`). Then each part of the page looks again (`stores/returns.ts`:
  `onReturn(check, renew)` or `onPull`) and finds those answers. A feed puts new posts on screen at
  once.
- **The page stays on screen and changes in one go**, when every answer is here. The loading
  animation of an opening page never shows for a pull, and no page is made anew. If an answer doesn't
  come, or takes over 20 s, the arrow goes and the page stays as it was.
- **It never starts by accident**: one finger, clearly downwards, on the page itself, at its top. Not
  on a map, a pop-up or the page behind one, a side panel, a chat or anything else that scrolls by
  itself, something that scrolls sideways, or while a field is being typed in.
- **Not where there is nothing to load**: the map, the create forms, sign-up, and the pages with a
  fixed text (About, privacy, the agreement).
- **The browser's own pull is off** on the pages that have ours (`overscroll-behavior`), so it never
  reloads twice, and stays on elsewhere.
- **It never holds up scrolling**: the listeners are passive, and the page moves with `top`, because
  a transform would take the bars fixed over the page along.

## Consequences

- A photo strip or a row of tabs at the top can't be used to pull; the page beside it can.
- An open chat has no pull: at its top, older messages load, and new ones arrive by themselves.
