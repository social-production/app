# 0125. One floating dock style, and feed cards A

Status: **accepted** (2026-11-30, owner's picks on the "Dock and avatar options" mockup:
Feed 1, Project 3, Cards A). Amends [0096](./0096-floating-bottom-nav.md) (the nav's
segments) and [0099](./0099-detail-dock-and-pages.md) (the detail dock's layout).

## Context
The owner on the phone dock: "I don't like how the button changes size depending on which we
select ... I don't like words on it." On the project dock: "I don't like the look of separated
buttons from dock" (the round back button and the Support / Oppose capsule). On feed cards: "the
rounded profile pictures ... also the text, they just look very AI." Three rounds of mockups
settled it: the nav keeps its floating capsule, + moves into it, and every detail dock is the
same capsule.

## Decision
- **Feed dock (phones):** the floating capsule, icons only, five equal buttons: Home,
  Notifications, +, Messages, More. The selected one gets a soft green pill behind a solid icon;
  nothing changes width. + opens the create menu just above the bar, the same panel as More
  (owner, 2026-11-30); the floating green + only
  stays on wider screens. Signed out keeps Home · Sign up · More.
- **Feed cards A:** circles for every picture (people, projects, channels), a type's glyph on
  its solid colour in white, one-letter initials on a solid colour picked from the name. The
  title, text, photos and actions use the card's full width under the header; a post's photos
  reach the card's edges. The app's default font is Roboto (Inter is no longer offered; a stored
  `inter` falls back to Roboto).
- **Project docks (Project 3):** the same capsule as the feed, five equal cells, back always
  first and inside it. The middle cell is the screen's main thing, where + sits on the feed:
  - Details: your stance. Before you vote, Support / Oppose sit in a row above the bar; once
    you vote they fold into the middle button (green, or red when you oppose), and tapping it
    opens the row again.
  - An open vote on an edit or update floats where the Support row sits, as one row (title,
    "2 of 3", ›). It has no vote buttons: tapping it opens the full vote page, where you read
    the change and vote (owner, 2026-11-30: "it should be clickable to open a full page where
    you assess and vote").
  - Take part: + opens the menu of what the phase can add; Votes (with a count) and the phase
    moves sit beside it. Not joined, Join takes the middle.
  - Requests and posts: the middle is your stance or like. A request's roles are on its page,
    with no dock button to scroll to them (owner, 2026-11-30).
  - Phase (the steps icon) is always a dock cell, even in a phase with nothing to add.
- No words on dock buttons; every one has an `aria-label` and a `title`.

## Consequences
- The nav and the detail docks share one look, so a dock never jumps when you open a project.
- Built in two PRs: the feed dock and cards first, then the project docks.
- The mockup: `https://claude.ai/artifact/4K65osz2TYewVzTZFud9Ug` (Options page).
