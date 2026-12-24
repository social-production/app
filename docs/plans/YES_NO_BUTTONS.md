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
| # | Place | File under `ui/src/lib` | Today |
| --- | --- | --- | --- |
| 1 | History card | `components/governance/VoteChoiceBar.svelte` in `DecisionHistoryCard` | square, red and green |
| 2 | Decision sheet's dock | same, `docked` | capsule × No Yes, Yes filled |
| 3 | Votes one after another | same, in `VoteDock` | capsule with Next |
| 4 | Plan sheet | same, in `components/plans/PlanSheet.svelte` | capsule with back |
| 5 | Batch vote | same, in `BatchInfoSheet` | capsule |
| 6 | Pull request vote | same, in `PullRequestSheet` | capsule |
| 7 | Channel and community votes | `features/projects/scopes/ScopeDecisionCard.svelte` | own style |
| 8 | Links between projects | `components/links/LinkVoteCard.svelte` | Approve first, then Oppose |
| 9 | Report votes | `components/moderation/ReportMenu.svelte` | chips |
| 10 | Report votes in a chat | `components/chat/BubbleMenu.svelte` | menu rows, fine as they are; check the order |
| 11 | Bot review | `features/people/BotReviewCard.svelte` | Real person, Bot |
| 12 | Holding body, in the list | `components/assets/HoldingBodyRow.svelte` | Support first |
| 13 | Holding body, its page | `features/assets/HoldingBodyPage.svelte` | Support first |
| 14 | Push relays | `features/network/PushRelays.svelte` | Support first |
| 15 | Moderator votes | `components/board/PlatformBoardPanel.svelte` | arrows; keep, `claude/moderator-powers` owns it |
| 16 | Invitations | `features/invites/InvitesPage.svelte` | own style |
| 17 | Follow requests on a profile | `features/people/FollowRequests.svelte` | Accept first |
| 18 | Follow requests in Settings | `features/settings/FollowSettings.svelte` | Accept first |
| 19 | Follow requests in notifications | `components/cards/NotificationCard.svelte` | "Accept follower" first |
| 20 | Being asked to do a role | `components/activities/ActivityRoles.svelte` | "Decline" as plain text |
| 21 | Are you sure? | `components/overlay/ConfirmDialog.svelte`, `TakeDialog.svelte` | check the order and the red |

Left alone: Support and Oppose arrows on posts, comments and feedback (a signal, not a question), and the call
screen. In the docks (2 to 6) the × | No | Yes capsule was approved on 18 November: keep it joined, but make both
answers neutral. Look for places this list misses.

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
