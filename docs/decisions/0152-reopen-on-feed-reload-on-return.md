# 0152: Opening the app starts on the feed; coming back reloads the page you're on

Date: 2026-12-17. Status: accepted (owner). Replaces the "reopen where you were" of 2026-11-24.

## Context

Since 2026-11-24 a home-screen app that restarted at its start page went back to the last page
you had open (`resumePlace.ts`, kept in `localStorage` as `sp.place`). The owner found that the
feed you went to next could show empty until you reloaded it, and asked for the reverse:

> if closing app and reopening it should just identify on feed and reload. But if I dont close
> the app and I return to it it should reload the page im on

## Decision

- **A fresh start opens the feed** and loads it. Nothing is remembered between launches.
- **Coming back to the open app** after a minute or more away (`visibilitychange`) wakes the
  account's app on the seed (ADR 0149), then remounts the current page (`{#key}` in the root
  layout) so it reads everything again, and scrolls back to where you were. The connection,
  shell, map and calls stay as they are. It doesn't reload while a text field holds unsent words,
  and a glance at another app (under a minute) changes nothing.
- The Home feed no longer counts a failed read of your channels as "none" (which showed an empty
  feed): it wakes the account, tries once more, and otherwise shows the error with its retry.

## Consequences

- A phone that discards the app in the background now reopens on the feed rather than on the
  page you had open; you can't tell the two apart from the page.
- `features/shell/refreshOnReturn.ts`; `services/awake.ts` wraps `holo`'s `pingAlive`.
