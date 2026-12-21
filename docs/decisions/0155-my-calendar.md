# 0155: My calendar

Status: accepted (owner, 18 Dec 2026). App only.

## Context
The owner asked for a personal calendar reached from the right rail, from the date on a feed card,
and from a date inside a page, with a modernised "My activity" rail. Mockups approved 18 Dec.

## Decision
- **What it shows:** sessions you signed up for; every session in spaces you belong to (dashed);
  commons loans (pick-up and return) and requests you help with; and, with "Show what's on near
  me", public sessions nearby from the map's markers.
- **Where it lives:** `/calendar`. It opens on the **month** (owner, 19 Dec: the rail already
  shows the week), drawn as the approved mockup: the month and year as the title (tap it to pick
  any month of any year; swipe, or ‹ › on a computer), a dot per kind of thing on each day (one
  solid colour each, so every busy day shows), and the chosen day's plans in a card under it.
  "Week" switches to the week strip over the next days' list; a tapped date opens its week.
- **"What's on near me"** is a small switch with its settings beside it: how far (2–50 km from
  your home area), which public things (events and meetups, project sessions, help requests),
  and dated things tagged with your public channels and communities wherever they are. Kept on
  the device.
- **The right rail** opens with "My activity", a Calendar button and a "This week" card above the
  Coming up · Votes · Requests tabs. Its items come from the rail's existing loop, so the calendar
  adds no new reads apart from "near me".
- **Tapping a date** on an event or request card, or in a page's facts, opens the calendar on that
  day with that thing outlined (it travels in the address, so it shows even if it isn't yours),
  with "Add to phone calendar", a one-off `.ics` download. Nothing is published or synced.

## Amended 21 Dec (owner)

- A swipe moves the month or week only when it is clearly sideways (twice as far across as down)
  and quick, so scrolling the page no longer jumps to another month and day. The chosen day stays
  in the address.
- Times sit in a fixed column that never wraps. Things that are over are faded with "Finished";
  things under way say "In progress".
- The rail's calendar button is a round icon in the "This week" card, in place of "Open calendar".
