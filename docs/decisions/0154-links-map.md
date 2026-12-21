# 0154: A links map, from voted links and things that moved

Status: accepted (owner, 18 Dec 2026). No integrity change.

## Context
Projects link to each other by a member vote (ADR 0042). The owner wants those links drawn on the
map as an optional overlay, together with links made automatically when commons or produce move
from one space to another, and wants events and help or service requests to be linkable too.
From a project's Links tab, "Show on the map" should open that project's web: its direct links
bright, the links of the pins tapped since in grey, and the whole web on request.

## Decision
- **The archivist derives the links** (`services/archive/src/links.rs`) while it reads each space's
  card, from records that already exist:
  - **voted:** approved link halves (`governance.link_sides`), made inactive by an approved sever;
  - **lent / used / produce:** passed asset requests made for another space (`for_space`), from the
    commons management project to the borrower; a lend is current while booked, out or overdue;
    a use-up of food, produce, seeds or meals is "produce", any other use-up "used";
  - **funded:** a fund at the buying, check-receipt or done stage links the project to the holding
    body's management project (`holding.list_holding`).
- **`/index/links?past=`** (gateway and the desktop app's `feed_index`, through `archive::api`)
  returns the nodes with their places and the edges. A voted edge needs both halves. Hidden and
  removed spaces are left out.
- **The map overlay:** a Links switch in the map filters, with Voted, the four automatic kinds and
  "Show past links". Voted lines are solid; automatic ones dashed, with an arrow in the direction
  things moved. With Links on, every link shows without tapping a pin (owner, 18 Dec), but only while both its pins are on screen (owner, 19 Dec); the filters' Links section is chips like the other sections (Hidden/Shown, the five kinds, Current only/Include past). Lines skip pins hidden inside a cluster's count, and places without a spot have no lines on the map (their Links tab lists them; the Online tray was dropped, owner 19 Dec). A pin's card offers **Links** (beside
  Directions and Open) when its space has any; that, or "Show links on the map" on a Links tab,
  focuses that space's web. While a web is shown its card replaces the pin's card (one card at a
  time), and the map fits every place in the web, loading that area's pins; tapping a linked pin
  grows the web and fits again (owner, 19 Dec). A space with no place of its own takes its first
  session's place for its lines.
- **Linkable by vote:** projects, events, and help and service requests, all through the existing
  link request (listing and network seed). Requests gain a Links tab.

## Consequences
- The links are as fresh as the archivist's round (minutes), like the rest of the index.
- No DNA change and no reset: the derivation is off-network code.

## Amended 21 Dec (owner)

- The floating key sits right of the map's attribution button, not over it.
