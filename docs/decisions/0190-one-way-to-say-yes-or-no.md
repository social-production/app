# 0190. One way to say yes or no, and five seconds to undo a final vote

Status: accepted (owner, 24 Dec 2026, option A). UI only, no reset. Plan:
[`YES_NO_BUTTONS.md`](../plans/YES_NO_BUTTONS.md), drawings `docs/mockups/yes-no.html`. Votes stayed final
in the network until [0191](0191-change-your-vote.md), which keeps the five seconds.

## Context
The same question looked different on every screen: square red and green blocks, capsules, chips and
plain text, with yes on the right in votes and on the left in follow requests. Red made voting no look
like a mistake. And a project vote can't be taken back, so a wrong tap stayed.

## Decision
- **One component, `AnswerPair`, and one stylesheet, `ux/answers.css`.** No first and yes second in the
  language's reading order, two pills of at least 46 px with a 10 px gap; as wide as their words on a
  computer. A `vote` looks the same on both sides, and your answer has a tick, words and the soft
  brand fill. An answer to a `person` fills the yes side.
- **No joined capsules on sheets** (owner, 24 Dec: "anything with the joined capsule needs to be replaced";
  this ends the joined docks of 18 Nov). Every sheet has a round × and its buttons as separate pills:
  votes, filters, create and plan steps. Toolbars of icons (a page's dock, the map's bottom bar) and the
  Support and Oppose arrows are not a sheet's buttons and stay as they are.
- **Red only for what destroys or ends something.** "Mark as bot" and "Dispute" are no longer red.
- **Words:** No and Yes for decisions, ending a link too, since the title says what is asked; Decline and
  Accept for people; Oppose and Support for marks.
- **A final vote waits 5 seconds** behind a bar with Undo. `domain/voteHold.ts` holds it, outside the
  buttons, with the project, the proposal and the choice as they were when tapped. One waits at a
  time: a second vote sends the first. Leaving the page, the app going to the background and signing out
  send it at once.
- **A vote is never lost.** It is kept on the device until the network has it, and goes out the next
  time the app opens if the app was closed on it. One that fails says so and offers to try again.
  Signing out stops once if a vote just failed; asking again signs out.
- **Your answer is laid over what the network says** (`domain/heldAnswers.ts`) while it waits and until the
  network shows it. Counts change only when the network's do.

## Consequences
- Others see a vote up to five seconds later than before.
- The vote sheet follows a decision by its id, not its place in the list, so it no longer skips one
  when the list sorts itself after a vote.
- Someone voting with the keyboard gets the focus on Undo, because five seconds is too short to
  reach it otherwise.
- `npm run test -w ui` runs unit tests with Node alone; `domain/` files it covers can't use Svelte runes.
