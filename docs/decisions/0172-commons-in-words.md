# 0172. Commons and links as lists in words

Status: **accepted** (2026-12-23; the owner approved the drawing `docs/mockups/links-and-commons.html`: "much nicer and friendlier"). UI only, no reset.

## Context
The Commons page and a project's Commons tab were tables of three numbers (quantity, storage, in use), with drop-down filters. A project's Links tab repeated a place once for every thing that moved. The owner asked for the same functions with a cleaner way to use them.

## Decision
- **Rows, not tables:** a picture for the kind of thing, its name, and in words whether it is free (`availability` in `domain/assets.ts`). The three numbers are in the item's details.
- **Details first:** a tapped item opens a sheet; its button goes to the project that keeps it. It used to go there at once.
- **Filters are chips,** and only those something in the list answers to.
- **The page's tabs** are Things, Funds, Groups and Holders (Mine first, when signed in). They were Commons, Commons management, Holding bodies and Funds.
- **What needs someone comes first** on a project's Commons tab: overdue loans, then requests waiting for a vote. An overdue loan now shows to its borrower too. The two main actions are at the top.
- **The Links tab has one row a place** (`domain/linkRows.ts`), joining the voted link and what moved. Empty sections don't show.

## Consequences
- An item that members can't use now ("Broken?", "Not yet here") keeps those words as its tag.
- The holding body's own page keeps its tables of money.
