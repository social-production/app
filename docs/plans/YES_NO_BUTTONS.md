# One way to say yes or no

Approved by the owner on 24 December 2026, option A. Drawings: `docs/mockups/yes-no.html`. UI only.

## The look
- The no side is on the left and the yes side on the right, in every language's reading order.
- Both are pills, at least 46 px high, with a 10 px gap. Equal widths on phones; as wide as their words on
  desktop (`claude/desktop-tidy` caps widths at 360 px).
- **Votes and marks are neutral:** both sides look the same. Your own answer gets the soft brand fill, a tick
  and words, never only a colour.
- **Answers to a person** (invitation, follow request, being asked to do a role): the yes side has the brand fill.
- **Red only for what destroys or ends something:** leaving, deleting, removing. Never for a vote.
- One stylesheet and one component for all of them. Remove the old rules they replace.

## Places (tick each off with a screenshot at 360 px, 390 px and 1440 px, light and dark)
| # | Place | File under `ui/src/lib` | Today | Done |
| --- | --- | --- | --- | --- |
| 1 | History card | `components/governance/VoteChoiceBar.svelte` in `DecisionHistoryCard` | square, red and green | ✓ pills |
| 2 | Decision sheet's dock | same, `docked` | capsule × No Yes, Yes filled | ✓ separate pills, both alike |
| 3 | Votes one after another | same, in `VoteDock` | capsule with Next | ✓ same; follows the decision by id |
| 4 | Plan sheet | same, in `components/plans/PlanSheet.svelte` | capsule with back | ✓ separate pills, both alike |
| 5 | Batch vote | same, in `BatchInfoSheet` | capsule | ✓ separate pills, both alike |
| 6 | Pull request vote | same, in `PullRequestSheet` | capsule | ✓ separate pills, both alike |
| 7 | Channel and community votes | `features/projects/scopes/ScopeDecisionCard.svelte` | own style | ✓ pills; your answer now shows in Settings › Decisions |
| 8 | Links between projects | `components/links/LinkVoteCard.svelte` | Approve first, then Oppose | ✓ pills, No and Yes, ending a link too |
| 9 | Report votes | `components/moderation/ReportMenu.svelte` | chips | ✓ pills beside the × |
| 10 | Report votes in a chat | `components/chat/BubbleMenu.svelte` | menu rows, fine as they are; check the order | ✓ rows kept; "Vote to keep" now above "Vote to remove", neither red |
| 11 | Bot review | `features/people/BotReviewCard.svelte` | Real person, Bot | ✓ pills |
| 12 | Holding body, in the list | `components/assets/HoldingBodyRow.svelte` | Support first | ✓ Oppose first |
| 13 | Holding body, its page | `features/assets/HoldingBodyPage.svelte` | Support first | ✓ Oppose first |
| 14 | Push relays | `features/network/PushRelays.svelte` | Support first | ✓ Oppose first (same component as 12) |
| 15 | Moderator votes | `components/board/PlatformBoardPanel.svelte` | arrows; keep, `claude/moderator-powers` owns it | – untouched, `claude/moderator-powers` owns it |
| 16 | Invitations | `features/invites/InvitesPage.svelte` | own style | ✓ pills |
| 17 | Follow requests on a profile | `features/people/FollowRequests.svelte` | Accept first | ✓ Decline first |
| 18 | Follow requests in Settings | `features/settings/FollowSettings.svelte` | Accept first | – gone since 26 December: Settings links to 17 and 19 |
| 19 | Follow requests in notifications | `components/cards/NotificationCard.svelte` | "Accept follower" first | ✓ Decline and Accept |
| 20 | Being asked to do a role | `components/activities/ActivityRoles.svelte` | "Decline" as plain text | ✓ pills; Accept is Join, safety steps included |
| 21 | Are you sure? | `components/overlay/ConfirmDialog.svelte`, `TakeDialog.svelte` | check the order and the red | ✓ pills; "Mark as bot" and "Dispute" no longer red |
| + | Is this batch still good? (missed by the list) | `features/projects/distribution/StockCard.svelte` | Still good first, red | ✓ "Mark as gone off" first, neither side red |
| + | Filter sheets: feed, channels, profile, distance, place, map (owner, 24 Dec) | `components/styles/ux/sheetdock.css` | joined capsule × Show results | ✓ round × and a filled pill, apart |
| + | Every other sheet, the create steps and the plan steps (owner, 24 Dec) | `ux/sheetdock.css`, `createflow.css`, `wizarddock.css` | joined capsule | ✓ separate pills; 2 to 6 too |

Left alone: Support and Oppose arrows on posts, comments and feedback (a signal, not a question), and the call
screen. In the docks (2 to 6) the × | No | Yes capsule was approved on 18 November; on 24 December the owner asked
for every joined capsule to go, so they are separate pills too. Both answers stay neutral. Look for places this list misses.

Words: No and Yes for decisions, Decline and Accept for people, Oppose and Support for marks. Links use No and
Yes too, unless ending a link needs clearer words.

## Five seconds to undo
A project vote can't be taken back once it is sent (ADR 0033), so it waits 5 seconds: a bar says "You voted yes"
with Undo. Only for votes that are final: 1 to 8. The others can be changed by tapping the other side.
- **Hold the vote in one shared place** that has captured the proposal and the choice when the button was tapped.
  Don't delay inside `VoteChoiceBar`: in `VoteDock` its `onChoose` reads `current`, which has moved on by then, so
  the vote would land on the next decision.
- Moving to the next vote or closing the sheet happens at once, as today.
- A second vote sends the first straight away. So do leaving the page, the app going to the background and
  signing out. Never lose a vote: if sending fails, say so and offer to try again.
- While it waits, the card shows your answer. Undo brings both buttons back.
- Screen readers hear the bar; Undo can be reached with the keyboard.

## Tests
A unit test for the holder (undo, five seconds, a second vote, closing, a failed send, and the right proposal when
voting through several). A browser test on a local seed that votes, undoes, votes again, votes through two
decisions in a row and checks both results after a reload.
