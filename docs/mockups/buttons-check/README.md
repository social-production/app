# Every sheet and its buttons

106 sheets, dialogs, wizards and forms in 300 states, on a phone 390 px wide, with sample data only.
Made by `tests/e2e/sheets.mjs`, which also checks the button rules (ADR 0192) on each of them.

![Sheets](390-light-00.jpg)

![Sheets](390-light-01.jpg)

![Sheets](390-light-02.jpg)

![Sheets](390-light-03.jpg)

![Sheets](390-light-04.jpg)

![Sheets](390-light-05.jpg)

![Sheets](390-light-06.jpg)

![Sheets](390-light-07.jpg)

![Sheets](390-light-08.jpg)

![Sheets](390-light-09.jpg)

![Sheets](390-light-10.jpg)

![Sheets](390-light-11.jpg)

![Sheets](390-light-12.jpg)

![Sheets](390-light-13.jpg)

![Sheets](390-light-14.jpg)

![Sheets](390-light-15.jpg)

![Sheets](390-light-16.jpg)

## The list

| Sheet | States | Component (`ui/src/lib/`) |
| --- | --- | --- |
| Voting on a plan | plan; question; answers; voted; no questions; may not vote | `components/plans/PlanSheet.svelte` |
| Votes one after another | several; one; voted; too new to vote | `components/governance/VoteDock.svelte` |
| A decision in History | card; open; voted; passed | `components/governance/DecisionHistoryCard.svelte` |
| Where should this go next? | choose; reason missing; busy; other votes only | `components/governance/PhaseMoveSheet.svelte` |
| Phase menu | open | `components/governance/PhaseMenu.svelte` |
| Moderators | can volunteer; candidate; moderator; only looking; failed; asks: volunteer; asks: step down; asks: withdraw; busy; how it works | `components/board/PlatformBoardPanel.svelte` |
| Voting on #platform | read | `components/board/NetworkVoteSheet.svelte` |
| Pull request vote and merge | vote; confirm the merge; voted; record the merge | `features/projects/software/PullRequestSheet.svelte` |
| Votes in a channel or community | several; one; none | `features/projects/scopes/ScopeVoteSheet.svelte` |
| New project | step 1; something missing; step 2; last step; the direct-use rule; asks: unsaved | `features/projects/create/CreateProject.svelte` |
| New private event | step 1; step 2; step 3; last step | `features/projects/create/CreateEvent.svelte` |
| New help request | step 1; step 2; step 3; last step | `features/projects/help/CreateHelpRequest.svelte` |
| New thread | step 1; last step; busy; failed | `features/projects/discussions/CreateThread.svelte` |
| New post | empty; written | `features/projects/discussions/CreatePost.svelte` |
| New channel or community | channel; community; busy | `features/projects/scopes/CreateScope.svelte` |
| What kind of plan? | choose | `features/projects/phases/PlanPhase.svelte` |
| Making a plan | step 1; step 2; stages; two stages; last step; event plan | `components/plans/PlanWizard.svelte` |
| Propose an edit | edit; saved at once; busy | `features/projects/detail/ProposeEditSheet.svelte`, `overlay/EditSheet.svelte` |
| Edit a thread or post | thread; post | `features/projects/discussions/EditSpace.svelte` |
| Link a project | step 1; last step; busy | `components/links/LinkComposer.svelte` |
| Software wizards | pull request, step 1; pull request, last step; who may merge; who may merge, last step; replace repository | `features/projects/software/SoftwareWizard.svelte` |
| Adjust a photo | cover; picture | `components/overlay/ImageCropper.svelte` |
| What’s new? | empty; written; busy | `components/overlay/UpdateSheet.svelte` |
| Add value | empty; failed | `components/values/AddValueSheet.svelte` |
| About a value | read | `components/values/ValueCard.svelte` |
| Add feedback | empty; busy | `components/feedback/FeedbackComposeSheet.svelte` |
| Report something | empty; ready; busy; sent | `components/moderation/ReportComposer.svelte` |
| A post’s ⋮ menu, and an open report | menu; vote on a report; voted; decided | `components/moderation/ReportMenu.svelte` |
| Share | open; picked | `components/overlay/ShareSheet.svelte` |
| A card’s channels and communities | list | `components/overlay/ScopeSheet.svelte` |
| Request service | empty; busy | `features/projects/requests/RequestComposer.svelte` |
| Request settings | unchanged; vote | `features/projects/requests/RequestSettingsSheet.svelte` |
| Your own request to a service | open | `features/projects/requests/RequestList.svelte` |
| Channel or community settings | settings; changed; organizer decides; decisions; only looking | `features/projects/scopes/ScopeSettingsSheet.svelte` |
| Remove someone from a community | asks | `features/projects/scopes/ScopeWhoDecides.svelte` |
| Discover channels and communities | list | `features/shell/ScopeDiscoverSheet.svelte` |
| Filter the feed | open | `features/projects/feed/FeedFilterSheet.svelte` |
| Filter a profile | open | `features/projects/feed/ProfileFeed.svelte` |
| Download a QR card | square; only the code | `features/projects/qrcard/QrCardSheet.svelte` |
| Join first? | asks | `features/projects/phases/JoinFirst.svelte` |
| Are you sure? | leave a project; delete a post, thread or comment; delete a message; make it public | `components/overlay/ConfirmDialog.svelte` |
| People in a project | list | `features/projects/members/MembersPage.svelte` |
| Looking at a photo | one; several | `components/overlay/PhotoViewer.svelte` |
| Five seconds to undo a vote | waiting; failed | `components/governance/HeldVoteBar.svelte` |
| New activity | step 1; step 2; step 3; last step; last step, session; failed; busy | `components/activities/ActivityWizard.svelte` |
| An activity | join; joined; asked to take a role; online | `components/activities/ActivityCard.svelte` |
| Safety steps before joining | read; agreed | `components/activities/SafetyJoinSheet.svelte` |
| A past activity: was it completed? | not answered; completed; uncompleted; a booking, both sides; rating | `components/activities/ActivityHistory.svelte`, `HistoryRating.svelte` |
| Borrow something | empty; ready; for a project; busy; failed; asked | `features/borrow/BorrowSheet.svelte` |
| Borrow from the commons, for a project | search; browse; private event | `features/projects/assets/RequestAssetSheet.svelte` |
| One thing in the commons | can be borrowed; damaged | `components/assets/ThingSheet.svelte` |
| Hand-over | goes out; received; comes back; 40 days late; only looking; failed | `features/projects/assets/HandOverSheet.svelte` |
| Record a gift | empty; ready; no holding body; failed | `features/projects/assets/RecordGiftSheet.svelte` |
| Record a payment | payment; ready; refund | `features/projects/assets/RecordPaymentSheet.svelte` |
| Start a fund | empty; ready | `features/projects/assets/StartFundSheet.svelte` |
| Donate | amount; signed out; how to pay; thanks; write a post; posted | `components/assets/DonateSheet.svelte` |
| How sharing and funds work | sharing; funds | `components/assets/CommonsHowSheet.svelte` |
| Produced for distribution | empty; delivered elsewhere | `features/projects/distribution/BatchSheet.svelte` |
| One batch | vote; voted; did it arrive?; on the way; gone off | `features/projects/distribution/BatchInfoSheet.svelte` |
| A batch’s list and hand-out | on the list; not on the list; no list; asks: how much; asks: leave the list | `features/projects/distribution/ItemSheet.svelte` |
| Say it didn’t happen? | asks | `features/projects/distribution/ItemSheet.svelte` |
| How to pay a holding body | read; edit | `features/assets/HoldingPay.svelte` |
| A holding body’s insurance | read; edit | `features/assets/HoldingInsurance.svelte` |
| Purchasers | list; asks: remove; asks: make founder | `features/assets/HoldingPurchasers.svelte` |
| Register a holding body | form | `features/assets/HoldingApplyForm.svelte` |
| Edit profile | edit; saving; failed | `features/people/EditProfileSheet.svelte` |
| Block someone | asks; busy | `features/people/BlockSheet.svelte` |
| Trust, and marking a bot | who; asks: mark as bot | `features/people/TrustSheets.svelte` |
| A list of people | list | `components/overlay/PeopleSheet.svelte` |
| Edit group, group info | manager; renamed; member; leaving; asks: unsaved | `components/messages/GroupInfoSheet.svelte` |
| New message | people | `features/messages/NewMessagePage.svelte` |
| New group | nobody; picked; name; busy | `features/messages/NewMessagePage.svelte`, `NewGroupName.svelte` |
| A chat’s menu, leaving a group | menu; asks: leave | `features/messages/ChatMenus.svelte` |
| Save a copy of chats | choose; with a password; saving; saved; nothing to save | `components/messages/SaveCopySheet.svelte` |
| Signing out before the account is saved | saving; account could be lost; chats could be lost | `components/account/LeaveDialogs.svelte` |
| Offer: a passkey | offer; busy; failed | `features/account/PasskeyOffer.svelte` |
| Offer: notifications | offer | `features/account/NotifyOffer.svelte` |
| Allow the microphone | asks; blocked | `features/calls/MicPrimer.svelte` |
| Account settings | your key; passkey; sign out; delete account; delete account, name typed | `features/settings/AccountSettings.svelte`, `settings/SettingPanel.svelte` |
| Profile settings | username; home area; about you | `features/settings/ProfileSettings.svelte` |
| Area and distance | place; distance | `features/settings/RegionalSettings.svelte` |
| Display timezone | list | `features/settings/TimezoneSetting.svelte` |
| A setting with choices | open | `components/settings/SettingChoice.svelte` |
| Language | list | `components/language/LanguagePicker.svelte` |
| Remove a device | empty; ready; failed | `features/settings/RemoveDevice.svelte` |
| Add a device | enter a code | `features/settings/link/LinkApprove.svelte` |
| Add this device? | asks; busy; wrong code; done | `features/settings/link/LinkConfirm.svelte` |
| My QR code, and scanning one | mine; scan | `features/settings/qr/QrPanel.svelte` |
| Wake people’s phones | offer; asked; members said yes; wrong key | `features/network/WakePhonesSheet.svelte` |
| Be a meeting point | about; address; testing; reached; not reached; nobody to test it; already on | `features/network/MeetingPointSheet.svelte` |
| A new version is ready | offer; busy | `features/network/UpdateOffer.svelte` |
| Signing up | username; your words; check the words; agreement; working | `features/account/SignupFlow.svelte` |
| Logging in with your words | empty; failed | `features/account/PhraseSignIn.svelte` |
| Waiting while logging in | can be cancelled | `features/account/ProgressSteps.svelte` |
| Sign in to create | open | `components/shell/SignInToCreate.svelte` |
| The More menu | signed in; signed out | `components/shell/MobileMoreSheet.svelte` |
| The + menu | open | `components/shell/CreateFab.svelte` |
| Map filters, place and links | filters; nothing here; links; place | `features/map/MapFilterCapsule.svelte`, `PlaceSheet.svelte` |
| A pin’s card | event; no links; help request | `features/map/MapPeek.svelte` |
| Directions | open | `features/map/DirectionsSheet.svelte` |
| A place’s links on the map | open; small; came from another | `features/map/LinksCard.svelte` |
| Several things in one place | list | `features/map/MapSpot.svelte` |
| Place it on the map | spot; no spot yet | `components/location/PinOnMapSheet.svelte` |
| Go to a month | open | `components/calendar/MonthPicker.svelte` |
| What’s on near me | open | `components/calendar/NearSettingsSheet.svelte` |
| Search | open; typed | `features/search/SearchOverlay.svelte` |

## Components without a picture of their own

| Component | Why |
| --- | --- |
| `components/overlay/OverlaySheet.svelte` | the frame of every sheet |
| `components/overlay/StepButtons.svelte` | the buttons of every sheet |
| `components/overlay/LeaveDialog.svelte` | seen in "New project" and "Edit group", asks: unsaved |
| `components/overlay/EditSheet.svelte` | seen in "Propose an edit" |
| `components/create/CreateSheet.svelte` | the frame of every create flow |
| `components/create/PolicyNotice.svelte` | seen in "New project", the direct-use rule |
| `components/plans/PlanWizardShell.svelte` | the frame of the activity and software wizards |
| `components/board/BoardConfirmSheet.svelte` | seen in "Moderators", asks |
| `components/board/BoardHowSheet.svelte` | seen in "Moderators", how it works |
| `components/settings/SettingPanel.svelte` | seen in "Account settings" and "Area and distance" |
| `components/governance/VoteChoiceBar.svelte` | the No and Yes of every vote sheet |
| `features/projects/distribution/TakeDialog.svelte` | seen in "A batch’s list and hand-out", asks: how much |
| `features/map/PlaceSheet.svelte` | seen in "Map filters, place and links", place |
| `features/messages/NewGroupName.svelte` | seen in "New group", name |
| `components/chat/ChatPanel.svelte` | its question is "Are you sure?", delete a message |
| `features/projects/discussions/DiscussionPage.svelte` | its questions are "Are you sure?", delete |
| `features/projects/detail/ProjectDetail.svelte` | its question is "Are you sure?", leave a project |
| `features/calls/CallHost.svelte` | the call screen stays as it is (owner) |
