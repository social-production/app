# 0189. The app on a big screen

Status: accepted (owner, 24 December 2026, from the drawings in `docs/mockups/desktop.html` on
branch `claude/real-devices`)

## Context

On a full-screen Windows PC the pages stretched: at 1920 px the Yes and No buttons in History were
791 px wide each. Popups had the phone's floating "Close" button, the map's filters sat in a row
under the map, and pins sometimes shook under the mouse.

## Decision

"A computer" is wider than 1080 px, as in the shell. Phones keep what they had.

- **One column.** The feed, #platform, channels, communities, profiles, projects, events, requests, posts and
  threads are 720 px wide and centred, the same with the rails open or closed
  (`features/shell/frameWidth.ts`). Action buttons are as wide as their words (`ux/desktop.css`).
- **Popups.** A round × in the top right corner, plain buttons at the bottom right
  (`ux/desktopsheets.css`). The phone's floating dock (`sheetdock.css`, `sheetjoin.css`) now loads
  for phones only. A popup with nothing to do but read has only the ×.
- **The map, not full screen** (wider than 900 px). The full-screen map's capsule sits at the top
  left with Upcoming and Links in it; full screen, my location and zoom share one capsule at the
  bottom right. The old filter row is gone, and When and Show live in the Filters popup.
- **Commons items, on phones too.** Items already carried photos (`Asset.photos`); the app now
  reads the first one. Managed by and Legal holder are links. The whole row under Needs attention
  opens the vote or the hand-over; someone who can't sign a hand-over can read it.
- **Pins are kept between redraws** (`maps/pins.ts`). Every redraw used to replace every pin, and a
  replaced pin under the mouse shrank and grew again. Only pins that changed are replaced now.

## Consequences

- `tests/e2e/desktop.mjs` fails when a page is wider than 720 px or a button wider than 360 px.
- The No and Yes buttons keep their look; their own drawings are waiting for the owner.
- The compass is gone from the map that isn't full screen, as drawn. A map turned with the right
  mouse button is turned back the same way, or in full screen.
- UI only: no DNA change, no reset.
