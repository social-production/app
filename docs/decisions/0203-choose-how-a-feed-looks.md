# 0203. Choose how a feed looks on a computer

Status: accepted (owner, 29 December 2026, from the drawings "9-feed-choice")

## Context

ADR 0189 put every feed in one column of 720 px on a computer. On a 1920 px screen that left most
of the screen empty, and people like different things: one wide list, or several columns.

## Decision

- **One button beside the filters**, on computers only (wider than 1080 px), opens a small panel:
  Columns (1, 2 or 3), Width, and Style (Feed or Cards). The feed changes behind it. It follows the
  browser's own popover: Escape and a click outside close it, and it stays put while the slider moves.
- **Any mix works**, on every feed: Home, Global, Region, channels, communities, #platform and
  profiles. Detail pages keep their 720 px.
- **Nobody chose: one plain column of 960 px**, a third wider than before, in the same order and look.
  It fits beside the open left panel at 1440 px.
- **What doesn't fit isn't lost.** A column is at least 380 px, or a card's buttons no longer fit on
  a line. With less room fewer columns show; the choice stays saved (`sp_feed_look`, on the device)
  and returns with the room.
- **Buttons and words keep their size** at every width, and a card's buttons stay together.
- **One list, drawn in columns.** The cards stay in the feed's order in the page, so the Tab key and
  screen readers follow it (`feedColumns.svelte.ts` only places them). They are dealt to the columns
  in turn, not to the shortest one, so more posts or a late photo never move a card to another
  column.

## Consequences

- Columns can end at different heights; that is the price of cards that stay where they are.
- `tests/e2e/feed-look.mjs` checks this at 1440 and 1920 px, and that phones didn't change.
- This replaces the 720 px of ADR 0189 for feeds only.
- UI only: no DNA change.
