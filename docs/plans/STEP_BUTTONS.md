# One way to go back, go on or leave

Approved by the owner on 24 December 2026: option A and the word "Next". Drawings:
`docs/mockups/step-buttons.html`. UI only. Follows `YES_NO_BUTTONS.md` and uses the same pills.

## The rules
- **Steps:** Back on the left, outlined and smaller; the main action on the right, filled with the brand colour,
  with a 10 px gap. In Arabic they mirror. The first step has no Back.
- **"Next"**, never "Continue", while another step follows. **The last button names what happens** ("Create
  activity", "Propose link"), never "Next", "Done" or "Submit".
- **One way out:** the × at the top. A Cancel that does the same goes away. Cancel stays only where there is no ×.
- **Leaving with something typed** asks "Leave without finishing?" with Discard on the left and Keep writing,
  filled, on the right. Nothing typed: it just closes.
- **A page that is only read** has one plain Close.
- **No joined capsules** in sheets and wizards any more, the vote sheets' × | No | Yes included. This replaces the
  owner's choices of 17, 18 and 23 November (`sheetdock.css`, `sheetjoin.css`, `wizarddock.css`). The dock of a
  project page (back, join, vote, share) is something else and stays.
- On desktop, popups follow `claude/desktop-tidy`: × in the corner, buttons at the bottom right.
- Buttons stay clear of the keyboard, the phone's edge and long words in any language.

## Places (tick each off at 360 px, 390 px and 1440 px, light and dark)
| Place | File under `ui/src/lib` |
| --- | --- |
| Making a plan, new activity, new session | `components/plans/PlanWizardShell.svelte`, `components/activities/ActivityWizard.svelte` |
| New project, event, thread, community, channel, service | `components/create/CreateSheet.svelte` and the flows that use it |
| Choosing a kind of plan | `features/projects/phases/PlanPhase.svelte` |
| Linking projects | `components/links/LinkComposer.svelte` |
| Voting on a plan, votes one after another | `components/plans/PlanSheet.svelte`, `components/governance/VoteDock.svelte`, `ScopeVoteSheet.svelte` |
| Signing up, logging in | `features/account/SignupFlow.svelte`, `PhraseSignIn.svelte`, `ProgressSteps.svelte` |
| New message, new group | `features/messages/NewMessagePage.svelte`, `NewGroupName.svelte` |
| Insurance and payment (Save comes before Cancel) | `features/assets/HoldingInsurance.svelte`, `HoldingPay.svelte` |
| × and Cancel together | `FeedbackComposeSheet`, `AddValueSheet`, `RequestComposer`, `RequestSettingsSheet`, `BlockSheet` |
| Adding a device | `features/settings/link/LinkApprove.svelte`, `LinkConfirm.svelte` |
| Edit profile, area, group | `EditProfileSheet`, `RegionalSettings`, `GroupInfoSheet` |
| Every other sheet with a `sheet-submit` (36 of them) | `grep -rn sheet-submit ui/src/lib` |

Look for places this list misses.

## Tests
A browser test that walks through each kind of flow and checks: the no or back side is on the left, no Cancel
beside a ×, no "Continue", nothing typed closes at once, something typed asks first, and Discard and Keep
writing do what they say.
