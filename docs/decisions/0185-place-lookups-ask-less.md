# 0185. Looking up places asks less, and only when you say so

Status: accepted (owner, 24 Dec 2026). No reset. Changes parts of ADR 0079, 0080, 0081 and 0093.

## Context
Four things about places kept the app out of Google Play, or broke somebody's rules:

- **A guess from your internet address.** With no place set, opening the map asked ip-api.com
  where the address is, over plain HTTP and without a question. Google requires personal data to be
  sent encrypted; the free service has no encrypted version and forbids commercial use.
- **The precise location.** From 27 January 2027 an Android app that asks for it must use Android's
  own location button or explain why not. "Near me" and a pin people can move don't need it.
- **Searching while typing.** OpenStreetMap forbids it on its free search (Nominatim), and could
  cut the app off.
- **One request a second.** The same rules allow one a second for everybody together. The seed
  counted 60 a minute, so a burst of 60 in one second passed.

## Decision
- **No guess from an internet address, anywhere.** `services/geo`'s hint, the gateway's
  `/locations/ip-hint` and Settings' "Network location" are gone. An app from before this gets a 404
  and shows the general view.
- **Without a saved place the map opens zoomed out**, with no pin and no distances, and asks nobody, the
  device included.
  "Use my location" is one tap away.
- **Approximate location only.** `ACCESS_FINE_LOCATION` is out of the Android manifest, nothing asks
  for high accuracy, and the iPhone app asks for reduced accuracy by default. "My location" on the pin
  map shows the neighbourhood, and the person moves the map the last bit.
- **Search on Enter or the magnifier** in all three place fields (`LocationPicker`, Settings, the
  Region sheet), with one shared button (`PlaceSearchButton`).
  A typed place that you leave without searching is still looked up once, so that it shows on the
  map (owner, 2026-12-15). That is one lookup of a finished name, not one for each letter.
- **One request a second for everybody** on one seed (or one device, in the apps): each waits its turn
  (`memo::Pace`), up to 6 seconds, then is told to try again. Answers from the last day skip the line.

## Consequences
- Finding a place takes one more tap, and nobody sees half-typed addresses.
- A busy moment makes people wait a few seconds. More people than that need our own Nominatim
  (`GEOCODING_PROVIDER_URL`) or a paid one.
- Each seed keeps its own count, but OpenStreetMap counts them all as one app. With one seed that is
  the same thing.
