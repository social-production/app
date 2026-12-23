# 0172. Commons and links as lists in words

Status: **accepted** (2026-12-23; the owner approved the drawing `docs/mockups/links-and-commons.html`: "much nicer and friendlier"). UI only, no reset.

## Context
The Commons page and a project's Commons tab were tables of three numbers (quantity, storage, in use), with drop-down filters. A project's Links tab repeated a place once for every thing that moved. The owner asked for the same functions with a cleaner way to use them.

## Decision
- **Rows, not tables:** a picture for the kind of thing, its name, and in words whether it is free (`availability` in `domain/assets.ts`). The three numbers are in the item's details.
- **Details first:** a tapped item opens a sheet; its button goes to the project that keeps it. It used to go there at once.
- **Three kinds, not six** (owner: "don't make too many divisions, like tools and equipment could be confusing"): Tools (with equipment and vehicles), Supplies (materials, food, anything else) and Spaces, in the lists, the filters and "Record a gift". Records keep the category they were made with (`kindOfThing` in `domain/assetTable.ts`).
- **Filters are chips:** All, Free now and the kinds that are here.
- **Links say Voted, Lent, Given or Bought by a fund,** on the Links tab, the map's card and its filters. "Given or used up" and "produce delivered" are both Given; the index still tells them apart.
- **The page's tabs** are Commons, Funds, Groups and Holders (Mine first, when signed in). Commons are never called "things" on labels and counts (owner, 23 Dec); one is an "item".
- **What needs someone comes first** on a project's Commons tab: overdue loans, then requests waiting for a vote. An overdue loan now shows to its borrower too. The two main actions are at the top.
- **The Links tab has one row a place** (`domain/linkRows.ts`), joining the voted link and what moved. Empty sections don't show.

## Consequences
- An item that members can't use now ("Broken?", "Not yet here") keeps those words as its tag.
- The holding body's own page keeps its tables of money.
