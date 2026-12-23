# 0173. Borrow from the item, for yourself or a project

Status: **accepted** (2026-12-23, the owner: "should be able to do it clicking on assets, either from the page details and commons tab, or from commons section itself"). No integrity change.

## Context
Borrowing started only from the borrowing project's own Commons tab. Someone looking at a ladder had no way to ask for it. Borrowing for yourself was agreed on 4 December (ADR 0138 §7) and the project DNA allows it (`for_user`), but no screen offered it.

## Decision
- **An item's details have Borrow,** wherever the item is listed. `ThingSheet` sends `sp:borrow`; `BorrowHost`, in the root layout, opens the request over the page, as Donate does.
- **Who is it for:** "Just me" first, or a project or event you're in that may borrow (for an organizer-run event, its organizers). Yours is one request in the group that keeps it, and only its members vote. A project's is the two halves it always was.
- **You sign for your own loan.** The person who borrowed for themselves opens the hand-over on the keeper's Commons tab without being a member, and signs "received" with no vote, as integrity requires.
- **Supplies start as "used up",** tools and spaces as lent. A fund for the delivery is only offered from a project, which is what can start one.
- An item that is broken, not here yet or changing holders has no Borrow.

## Also: a shared fund shows the fund
A post's feed summary was its first paragraph, which dropped the link the post ends with. The archivist now keeps that link (`services/archive/src/posts.rs`), so posts already shared are repaired, and `QuotedFund` shows the fund with its bar and Donate instead of the project that holds it.

## Consequences
- Finding your projects reads each of them, so it happens only when "My project" is chosen.
- `tests/e2e/borrow.mjs` covers this, after `demo-assets.mjs` has made its commons.
