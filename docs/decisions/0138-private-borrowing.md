# 0138: How private spaces use the network's assets

Status: accepted (owner, 4 Dec 2026). Extends ADR 0136. Built with assets phase 4 and
goes live with the next network reset (it changes integrity rules).

## Context
Private events and communities (ADR 0061, 0068) take part in the network's economy, but what
happens inside them is hidden from everyone else. Under ADR 0136 a private event borrowed through a
two-sided vote, half of it inside the private space. That left ways for assets to get stuck:
- a return needed the borrower's sign-off and vote, so a group that never signed kept the asset
  "on loan" forever;
- the managing project couldn't see the private half of the vote, so it had to take it on trust;
- nobody in particular was answerable for the item;
- nothing happened when a loan ran late.

Already settled and unchanged: private spaces hold nothing (only approved holding bodies do),
public items can't move into private spaces (ADR 0126), and anything built on network land stays
the network's.

## Decision
1. **Asset management projects are public only.** Every asset and every fund record lives in the
   commons, in its managing project, so the network can always see where things are.
2. **A private space borrows through a named member, the custodian.** The member requests in the
   managing project for the space. The request names the space and the custodian; nothing else
   from inside the space is shown. The custodian is answerable for the item. Private spaces get
   the same terms as everyone else: no shorter loans or other extra limits.
3. **Returns are decided by the managing project alone.** It has the item in hand, so its members
   confirm "received back" by their own vote. The borrower's "sent" is optional.
4. **Overdue blocks new borrowing, with a warning.** Once a return date passes, the loan shows
   as overdue on the asset, on the custodian and on the borrowing space (project, service, event
   or community). While it is overdue:
   - the custodian can't borrow anything, for themselves or for any space;
   - nobody can borrow on behalf of that space;
   - other members of the space can still borrow for themselves or for other spaces.
   Anyone who tries is not silently refused: they see a warning naming the overdue item, its
   return date and the managing project, and the request can't be sent until it's back or
   written off.
5. **Write-off needs 30 days overdue and a vote.** From 30 days past the return date, the
   managing project may propose writing the item off; its members vote as usual. Once written
   off, the overdue mark clears and borrowing reopens. Nothing else happens to the person or
   space (ADR 0136's no-penalty rule stands).
6. **When a private event ends, everything it borrowed is due straight away.**
7. **Private spaces can raise funds.** The fund lives in the commons with a public managing
   project and an approved holding body, and the money and the item bought are held by that body.
   The fund names the private space it's for. This replaces ADR 0136's open question about funds
   raised by private events.

## Consequences
- Simpler than the two-sided vote: a private space's request is one public request with a named
  custodian, so the integrity rules no longer pair a hidden half.
- A person carries the responsibility for a group's borrowing. That is the price of keeping the
  group's content private and the records whole.
- Overdue state is read from public records only, so every node agrees on who is blocked.
- Integrity changes (the custodian and space on a request, the manager-only return, write-off
  after 30 days overdue, funds naming a private space): one network reset, together with the
  phase 4 work.
