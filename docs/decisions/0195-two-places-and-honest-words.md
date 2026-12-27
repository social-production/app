# 0195. Two places with two names, and words that say what happens

Status: **accepted** (2026-12-26, cloud session; the owner asked to fix what the platform map found, #631)

## Context
The map of the platform found buttons that did more or less than they said, and two place settings
people mixed up. The commons asked for your "home area" but read the other one, so its notice never
went away.

## Decision
- **Home area** is the town on your profile, for everyone to see. The commons and the holding body
  guide read this one. The profile keeps only words ("Fitzroy, Victoria"), and a field for the
  country would be an integrity change (a network reset). So the country comes from the words when
  they name one, else from the place picked on this device, else from the starting place when it is
  the same town. When it can't be told, the commons claims nothing about your country.
- **Starting place** (was "Default location", ADR 0081) is where the Region feed and the map open.
  Only this device knows it. The two stay apart: one is public, one is not.
- **A typed place is not a place** where the app needs a spot on the map: the button waits until one is
  picked, and the only match is picked for you.
- **Hide chat** replaces "Delete chat": it leaves your list until someone writes, and nothing is
  deleted. A group has only Leave group.
- **Asking first** covers what you can't simply tap back: leaving, removing a person, a photo or a
  cover, and cancelling a request. "Copied" shows only when something was copied.
- One word for one thing: the table in [the glossary](../GLOSSARY.md), kept by a test.

## Consequences
- UI only, no reset.
- On a second device the country of an older Home area may be unknown until it is picked again there.
- `tests/e2e/oddities.mjs` checks each fix without a network.
