# 0155: My calendar

Status: accepted (owner, 18 Dec 2026). App only.

## Context
The owner asked for a personal calendar reached from the right rail, from the date on a feed card,
and from a date inside a page, with a modernised "My activity" rail. Mockups approved 18 Dec.

## Decision
- **What it shows:** sessions you signed up for; every session in spaces you belong to (dashed);
  commons loans (pick-up and return) and requests you help with; and, with "Show what's on near
  me", public sessions nearby from the map's markers.
- **Where it lives:** `/calendar`. A week strip with dots on busy days over a day-by-day list; a
  Month view with ‹ › and month and year pickers (owner: "can change month or year").
- **The right rail** opens with "My activity", a Calendar button and a "This week" card above the
  Coming up · Votes · Requests tabs. Its items come from the rail's existing loop, so the calendar
  adds no new reads apart from "near me".
- **Tapping a date** on an event or request card, or in a page's facts, opens the calendar on that
  day with that thing outlined (it travels in the address, so it shows even if it isn't yours),
  with "Add to phone calendar", a one-off `.ics` download. Nothing is published or synced.
