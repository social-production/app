# UX map: where every screen, dock, sheet, card and button lives

The index for UX and modernisation work, in three parts:

1. **The guide**, by hand: how to work on UX, the shell, buttons, cards and marks.
2. **[Every screen, bar, sheet and menu](#every-screen-bar-sheet-and-menu)** with its files, state
   and browser test, made by `node scripts/map.mjs` from `docs/map/parts/*.json`. The same data
   makes **[the map with pictures](map/index.html)** in plain words, where every place has an id
   such as `project.history` for the owner to point at.
3. **[The inventory](#inventory)**: every route, component and stylesheet with its one-line
   purpose, made by `python3 scripts/ux-map.py` from each file's first doc comment.

`scripts/check-fast.sh` fails when 2 or 3 is out of date, or when a page, sheet or menu is missing.

How the code is layered (`docs/CODE_RULES.md`, CI-enforced):

- **`routes/`**: one thin `+page.svelte` per URL that mounts a feature.
- **`lib/features/`**: screens and their state (`*State.svelte.ts`). They may call
  `lib/services`.
- **`lib/components/`**: presentational parts. They never import services, stores or holo,
  and get data and callbacks as props.
- **`lib/services`, then `lib/holo`**: data. Only `lib/holo` talks to Holochain.

Strings go through `t()` (`lib/i18n/index.ts`) and are all listed in [STRINGS.md](STRINGS.md). Russian lives in `lib/i18n/ru/partNN.ts`
(the newest part takes new strings). Times follow the display zone
(`stores/displayZone.svelte.ts`).

## Working on UX

- **Check at phone size.** Use 390 px, light and dark. A throwaway
  `ui/src/routes/zz-<name>/+page.svelte` can mount a component with fake props; delete it
  before committing (lint fails on leftovers).
- **Redesigns get a mockup first.** The owner approves it before the build.
- **Styles come in two layers:**
  - `lib/components/styles/*.css` is ported from web by `scripts/port-styles.py`. Never
    hand-edit it; add to `PORTS` and re-run.
  - `lib/components/styles/ux/*.css` is the UX pass on top. Edit here. `ux/index.css` loads
    it all from `AppShell`, and `ux/tokens.css` holds the shared tokens (floating controls,
    capsules, radii).
- **Colours:** text on brand-green fills uses `var(--page-bg)` (or `--on-brand`), never
  `#fff`.
- **Buttons: which kind goes where.**
  - *Under a form, in a sheet or a wizard (ADR 0192):* separate pills, at most two in a row. Back on
    the left, the main action on the right: `StepButtons`, or a sheet's `.sheet-actions`, both styled
    by `ux/stepbuttons.css`. The × at the top is the only way out; no Cancel beside it. Leaving
    with something typed asks first, by itself (`actions/leaveGuard.svelte.ts`).
  - *A yes or no (ADR 0190):* `components/governance/AnswerPair.svelte`, or `VoteChoiceBar` for votes,
    with `ux/answers.css`: no first, yes second. Red only for what ends or destroys something.
  - *A page's own bottom bar:* the one place left with joined segments, in one floating capsule
    beside the round back button (`DetailActionDock`; `ux/dock.css`, `ux/dockjoin.css`). The owner
    likes the project page's bar: leave it as it is.
  - `node tests/e2e/sheets.mjs` opens every sheet with sample data and checks these rules.

## The shell (on every page)

| Part | File | Styles |
| --- | --- | --- |
| Root hosts: shell, calls, map, search, share, photo crop | `routes/+layout.svelte` | |
| Boot splash before the app mounts | `ui/src/app.html` (`#boot-shell`), then `components/loading/OpeningScreen.svelte` | `ux/loading.css` |
| Shell frame: rails, nav, FAB, auth notice | `features/shell/AppShell.svelte` | `ux/rails.css`, `ux/topbar.css` |
| Top bar (phone) | `components/shell/Topbar.svelte` | `ux/topbar.css` |
| Left rail (desktop nav) | `components/shell/LeftRail.svelte`, `RailLinkRow.svelte` | `rail.css`, `ux/rail.css` |
| Right rail (activity, upcoming, cleared) | `features/shell/RightRailPanel.svelte`, `components/rail/*` | `ux/railcards.css`, `ux/railtabs.css` |
| Bottom nav (phone) and its More sheet | `components/shell/MobileBottomNav.svelte`, `MobileMoreSheet.svelte` | `ux/controls.css` |
| Create button and its menu | `components/shell/CreateFab.svelte`, `features/shell/createLinks.ts` | `fab.css` |
| "Sign in to …" notice | `features/shell/AuthActionNotice.svelte`, `stores/authNotice.svelte.ts` | `notice.css` |
| Channel and community discovery sheet | `features/shell/ScopeDiscoverSheet.svelte` | `ux/discover.css` |
| Share sheet host | `features/shell/ShareHost.svelte`, then `components/overlay/ShareSheet.svelte` | `ux/sharesheet.css` |
| Photo crop host | `features/shell/PhotoCropHost.svelte`, then `components/overlay/ImageCropper.svelte` | `ux/cropper.css` |
| Search overlay | `features/search/SearchOverlay.svelte` | `ux/searchoverlay.css` |
| Map panel and full map | `features/map/MapHost.svelte`, `MapPanel.svelte` | `ux/mapfull.css`, `ux/mappins.css` |
| Calls | `features/calls/CallHost.svelte`, `components/calls/CallControls.svelte` | `calls.css` |
| Back buttons | `components/BackButton.svelte`, `stores/backButtons.svelte.ts` | `ux/backbuttons.css` |

## Bars and sheets: the shared pieces

| Piece | File |
| --- | --- |
| The bar at the bottom of a detail page (portal target `#detail-participation-actions`) | `components/DetailActionDock.svelte` |
| What a phase adds to that bar: the green + and the phase button | `components/governance/PhaseWorkToolbar.svelte`, `AddMenu.svelte`, `PhaseMenu.svelte`, `components/RoundPlusButton.svelte` |
| The vote waiting above that bar | `components/governance/VoteDock.svelte` |
| Every sheet: from the bottom on phones, a centred popup on a computer | `components/overlay/OverlaySheet.svelte` (`ux/sheets.css`, `ux/desktopsheets.css`) |
| A form with steps behind the + button; other wizards | `components/create/CreateSheet.svelte` (`ux/createsteps.css`); `components/plans/PlanWizardShell.svelte` |
| A small question; "Leave without finishing?" | `components/overlay/ConfirmDialog.svelte`, `LeaveDialog.svelte` |
| What every vote sheet shows | `components/governance/VoteDecisionBody.svelte`, `VoteTally`, `VoteChoiceBar`, `VoteKicker` (`ux/decisionsheet.css`) |

## Feed cards

- **The router:** `components/cards/SpaceCard.svelte` picks the card for a space's mode:
  `ProjectCard`, `EventCard`, `HelpRequestCard` or `ThreadCard`.
- **Posts:** `PersonalSpaceCard`, then `PersonalPostCard`.
- **Activity rows:** `ProjectActivityCard` and `CommentActivityCard`.
- **Card parts:**
  - `FeedSurface` (the frame) and `FeedCardTop` (kind, author, time)
  - `ContentMetaRow`, `CardFacts`, `FactLine`, `PlaceRow` and `NextSession`
  - `FoldedText`, `PostPhotos`, `QuotedCard` and `LinkedPostBody`
  - `FeedActions` (the pill bar: comments, share, ⋯)
- **Your own vote:**
  - `SignalStrip` (projects and events: ▲ % ▼) and `VoteStrip` (▲ count ▼) colour your
    Support or Oppose from `card.mine`.
  - `services/myVotes.ts` fills it from your chain.
- **Map cards:** `components/map/MapDiscoveryCard.svelte` and `features/map/MapResults.svelte`.
- **Styles:** `ux/feed.css`, `ux/feedrow.css`, `ux/feedpills.css`, `ux/quotecard.css` and
  `ux/nextsession.css`.

## Buttons, controls and menus

| Control | File |
| --- | --- |
| Pill choice / segmented choice | `components/PillChoice.svelte`, `SegmentedChoice.svelte` |
| ⋯ menu button and popover | `components/IconMenuButton.svelte`, `IconPopoverMenu.svelte` (`ux/menus.css`) |
| Choice rows in sheets | `components/create/ChoiceRows.svelte` (`ux/choicerows.css`) |
| Setting row, switch, choice | `components/settings/SettingRow.svelte`, `SettingSwitch`, `SettingChoice` (`ux/settingrows.css`) |
| Follow / Message | `features/people/FollowButton.svelte`, `MessageButton.svelte` |
| Report control and menu | `components/moderation/ReportControl.svelte`, `ReportMenu`, `CardReport` |
| Language picker | `components/language/LanguagePicker.svelte` |
| Location and radius | `components/location/LocationPicker.svelte`, `components/map/RadiusChips.svelte` |
| Map filter capsule | `features/map/MapFilterCapsule.svelte` (`ux/mapcapsule.css`; on a computer `ux/mapbar.css`), `MapControls.svelte` |
| Infinite scroll | `components/InfiniteSentinel.svelte` |

## Marks, badges and icons

| Mark | File |
| --- | --- |
| Paused account badge | `components/people/PausedBadge.svelte` (`paused.css`) |
| Standing (Full, New) | `components/people/PlaceStanding.svelte` |
| Private / closed space | `components/cards/PrivateMark.svelte` |
| Chat marks (pinned, muted) | `components/messages/ChatMarks.svelte` |
| Status pill | `components/StatusPill.svelte` |
| Unread count | `components/icons/CountBadge.svelte` |
| Avatars | `components/icons/AvatarBadge.svelte`, `components/PersonChip.svelte` |
| Kind and scope glyphs (feed, map pins) | `components/icons/KindGlyph.svelte`, `ScopeGlyph`, `SurfaceIcon`, `ToolbarIcon` |
| Empty states and feed end | `components/empty/EmptyState.svelte`, `FeedEnd` (`ux/empty.css`) |
| Loading | `components/loading/*` (skeletons, `LoadingLine`) |

<!-- MAP:START (made by scripts/map.mjs; do not edit by hand) -->

## Every screen, bar, sheet and menu

296 places. The same list with pictures, plain words and how to get to each one is [docs/map/index.html](map/index.html);
as data it is [map/map.json](map/map.json). `f/` is `ui/src/lib/features/`, `c/` is `ui/src/lib/components/`, and tests are `tests/e2e/<name>.mjs`.

### Everywhere

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `shell.top-bar` | Top bar | `c/shell/Topbar.svelte` |  | shell |
| `shell.bottom-bar` | Bottom bar | `c/shell/MobileBottomNav.svelte`, `f/shell/navTabs.ts` |  | shell |
| `shell.pull-to-reload` | Pull down to reload | `f/shell/PullToReload.svelte`, `f/shell/pullGesture.ts`, `f/shell/reloadPage.ts` | `stores/returns.ts` | pull-to-reload |
| `shell.activity-coming-up` | My activity: Coming up | `f/shell/RightRailPanel.svelte` | `stores/activityRail.svelte.ts` | rail |
| `shell.activity-votes` | My activity: Votes | `f/shell/RightRailPanel.svelte` | `stores/activityRail.svelte.ts` | rail |
| `shell.activity-requests` | My activity: Requests | `f/shell/RightRailPanel.svelte` | `stores/activityRail.svelte.ts` | rail |
| `shell.search` | Search | `f/search/SearchOverlay.svelte` | `f/search/liveSearch.ts` | search, sheets |
| `search.results` | Search results | `f/search/SearchPage.svelte` |  | search |

**Popups and forms**

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `shell.create-menu` | The + menu | `c/shell/CreateFab.svelte`, `f/shell/createLinks.ts` |  | shell |
| `shell.sign-in-prompt` | Sign in to take part | `c/account/SignInPrompt.svelte`, `f/shell/AuthActionNotice.svelte`, `f/shell/memberPages.ts`, `stores/signInPlace.ts` | `stores/authNotice.svelte.ts` | sign-in-prompt, guests, sheets |
| `shell.sign-in-to-create` | Sign in to create | `c/shell/SignInToCreate.svelte` |  | sheets |
| `shell.more` | The More menu | `c/shell/MobileMoreSheet.svelte` |  | shell, sheets |
| `shell.look-guest` | Light, dark and language, signed out | `c/shell/GuestLook.svelte`, `c/shell/ThemeChoice.svelte` | `stores/appearance.svelte.ts` | guest-look |
| `shell.more-guest` | The More menu, signed out | `c/shell/MobileMoreSheet.svelte` |  | guests, sheets |
| `shell.networks` | Channels and communities panel | `c/shell/LeftRail.svelte`, `c/shell/RailLinkRow.svelte` |  | shell, rail |
| `shell.discover` | Discover channels and communities | `f/shell/ScopeDiscoverSheet.svelte` |  | discover, sheets |
| `shell.activity` | My activity panel | `f/shell/RightRailPanel.svelte`, `f/shell/RailWeek.svelte` | `stores/activityRail.svelte.ts` | rail |
| `shell.signed-out-notice` | Why you were signed out | `f/shell/AuthActionNotice.svelte` | `stores/authNotice.svelte.ts` | sheets |
| `shell.share` | Share | `c/overlay/ShareSheet.svelte`, `c/overlay/ShareUserMenu.svelte`, `c/overlay/ShareActions.svelte`, `f/shell/ShareHost.svelte` |  | shell, sheets |
| `shell.photo` | Looking at a photo | `c/overlay/PhotoViewer.svelte` |  | attachments, sheets |
| `shell.crop` | Adjust a photo | `c/overlay/ImageCropper.svelte`, `f/shell/PhotoCropHost.svelte` |  | scope-pictures, sheets |
| `shell.options` | The ⋮ menu of a post, thread, project or comment | `c/moderation/ReportMenu.svelte`, `c/moderation/ReportControl.svelte`, `c/moderation/CardReport.svelte` |  | reports, edits, sheets |
| `shell.report-vote` | Vote on a report | `c/moderation/ReportMenu.svelte` |  | reports, sheets |
| `shell.report` | Report something | `c/moderation/ReportComposer.svelte`, `c/chat/ChatReportComposer.svelte` |  | reports, message-reports, sheets |
| `shell.card-places` | A card’s channels and communities | `c/overlay/ScopeSheet.svelte` |  | sheets |
| `shell.are-you-sure` | Are you sure? | `c/overlay/ConfirmDialog.svelte`, `f/projects/detail/ProjectDetail.svelte`, `f/projects/discussions/DiscussionPage.svelte`, `c/chat/ChatPanel.svelte` | `f/projects/detail/detailState.svelte.ts` | edits, chat, sheets |
| `shell.leave-unfinished` | Leave without finishing? | `c/overlay/LeaveDialog.svelte` |  | steps, sheets |
| `shell.undo-vote` | Five seconds to undo a vote | `c/governance/HeldVoteBar.svelte`, `f/shell/HeldVoteHost.svelte` |  | undo-votes, sheets |
| `shell.new-version` | A new version is ready | `f/network/UpdateOffer.svelte` |  | sheets |

### Account

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `account.log-in` | Log in | `f/account/PhraseSignIn.svelte`, `f/account/Welcome.svelte` |  | accounts |
| `account.this-device` | Add this device to your account | `f/settings/link/LinkWaiting.svelte`, `f/settings/link/LinkDevicePage.svelte` |  | devices |
| `account.add-device` | Add a device | `f/settings/link/LinkApprove.svelte`, `f/settings/link/LinkDevicePage.svelte` |  | devices |
| `account.how-to-delete` | Delete your account (help page) | `f/account/DeleteAccountPage.svelte`, `c/account/LeaveSummary.svelte` |  |  |

**Popups and forms**

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `account.sign-up` | Sign up: username | `f/account/SignupFlow.svelte`, `f/account/Welcome.svelte`, `f/account/OnboardingPage.svelte` |  | accounts |
| `account.sign-up-words` | Sign up: your 24 words | `f/account/SignupFlow.svelte` |  | accounts, sheets |
| `account.sign-up-check` | Sign up: check the words | `f/account/SignupFlow.svelte` |  | accounts, sheets |
| `account.sign-up-agreement` | Sign up: community agreement | `f/account/SignupFlow.svelte`, `c/account/CommunityAgreement.svelte`, `c/account/JoinTicks.svelte` |  | accounts, sheets |
| `account.sign-up-working` | Making the account | `f/account/SignupFlow.svelte` |  | accounts, sheets |
| `account.log-in-wait` | Waiting while logging in | `f/account/ProgressSteps.svelte` |  | accounts, sheets |
| `account.confirm-device` | Add this device? | `f/settings/link/LinkConfirm.svelte` |  | devices, sheets |
| `account.offer-passkey` | Offer: a passkey | `f/account/PasskeyOffer.svelte` |  | accounts, sheets |
| `account.offer-notifications` | Offer: notifications | `f/account/NotifyOffer.svelte` |  | sheets |
| `account.offer-lock-screen` | Offer: calls on the lock screen | `f/account/LockScreenOffer.svelte` |  |  |
| `account.not-saved-yet` | Signing out before the account is saved | `c/account/LeaveDialogs.svelte`, `f/account/AccountGate.svelte` |  | sheets |

### Home

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `home.feed` | Home feed: Global | `f/projects/feed/ProjectFeed.svelte`, `f/projects/feed/FeedHeader.svelte` | `f/projects/feed/homeFeedState.svelte.ts` | shell, coming-back |
| `home.mine` | Home feed: Home | `f/projects/feed/ProjectFeed.svelte`, `f/projects/feed/FeedHeader.svelte` | `f/projects/feed/homeFeedState.svelte.ts` | follows |
| `home.region` | Home feed: Region | `f/projects/feed/ProjectFeed.svelte` | `f/projects/feed/regionState.svelte.ts` | region |
| `home.card` | A card in the feed | `c/cards/SpaceCard.svelte`, `c/cards/ProjectCard.svelte`, `c/cards/EventCard.svelte`, `c/cards/HelpRequestCard.svelte`, `c/cards/ThreadCard.svelte`, `c/cards/PersonalPostCard.svelte`, `c/cards/FeedActions.svelte`, `c/cards/FeedCardTop.svelte` |  | projects |

**Popups and forms**

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `home.empty` | An empty feed | `f/projects/feed/HomeFeedEmpty.svelte` |  | region, discover, oddities |
| `home.filters` | Filter the feed | `f/projects/feed/FeedFilterSheet.svelte`, `f/projects/feed/FeedFilterBar.svelte` | `f/projects/feed/feedState.svelte.ts` | shell, sheets |
| `home.look` | Feed layout | `f/projects/feed/FeedLook.svelte`, `f/projects/feed/feedColumns.svelte.ts` | `stores/feedLook.svelte.ts` | feed-look |
| `home.region-filters` | Filter the feed, with place and distance | `f/projects/feed/RegionControls.svelte`, `f/projects/feed/FeedFilterSheet.svelte` | `f/projects/feed/regionState.svelte.ts` | region |

### Starting something

**Popups and forms**

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `create.post` | New post | `f/projects/discussions/CreatePost.svelte` |  | threads, sheets |
| `create.thread` | New thread: title and text | `f/projects/discussions/CreateThread.svelte` |  | threads, sheets |
| `create.thread-tags` | New thread: where people find it | `f/projects/discussions/CreateThread.svelte`, `f/projects/scopes/ScopeTagsStep.svelte` |  | threads, sheets |
| `create.project-basics` | New proposal: what you propose | `f/projects/create/CreateProject.svelte` | `f/projects/create/createState.svelte.ts` | projects, steps, sheets |
| `create.project-tags` | New proposal: where people find it | `f/projects/create/CreateProject.svelte`, `f/projects/scopes/ScopeTagsStep.svelte` | `f/projects/create/createState.svelte.ts` | projects, sheets |
| `create.project-place` | New proposal: where it happens | `f/projects/create/CreateProject.svelte`, `c/create/LocationIntent.svelte` | `f/projects/create/createState.svelte.ts` | projects, places, sheets |
| `create.project-check` | New proposal: check and publish | `f/projects/create/CreateProject.svelte` | `f/projects/create/createState.svelte.ts` | projects, sheets |
| `create.direct-use` | The direct-use rule | `c/create/PolicyNotice.svelte` |  | sheets |
| `create.event-basics` | New private event: what is happening | `f/projects/create/CreateEvent.svelte` | `f/projects/create/eventCreateState.svelte.ts` | private-events, events, sheets |
| `create.event-audience` | New private event: who can find it | `f/projects/create/CreateEvent.svelte` | `f/projects/create/eventCreateState.svelte.ts` | private-events, sheets |
| `create.event-invite` | New private event: who is invited | `f/projects/create/CreateEvent.svelte` | `f/projects/create/eventCreateState.svelte.ts` | private-events, sheets |
| `create.event-control` | New private event: who runs it | `f/projects/create/CreateEvent.svelte` | `f/projects/create/eventCreateState.svelte.ts` | private-events, sheets |
| `create.event-place` | New private event: where it happens | `f/projects/create/CreateEvent.svelte` | `f/projects/create/eventCreateState.svelte.ts` | private-events, sheets |
| `create.event-plan` | New private event: when, and what happens | `f/projects/create/CreateEvent.svelte` | `f/projects/create/eventCreateState.svelte.ts` | private-events, sheets |
| `create.event-check` | New private event: check and publish | `f/projects/create/CreateEvent.svelte` | `f/projects/create/eventCreateState.svelte.ts` | private-events, sheets |
| `create.request-basics` | New request: what you need | `f/projects/help/CreateHelpRequest.svelte` | `f/projects/help/helpCreateState.svelte.ts` | help-requests, sheets |
| `create.request-place` | New request: where it is | `f/projects/help/CreateHelpRequest.svelte` | `f/projects/help/helpCreateState.svelte.ts` | help-requests, sheets |
| `create.request-time` | New request: when | `f/projects/help/CreateHelpRequest.svelte` | `f/projects/help/helpCreateState.svelte.ts` | help-requests, sheets |
| `create.request-tags` | New request: where people find it | `f/projects/help/CreateHelpRequest.svelte`, `f/projects/scopes/ScopeTagsStep.svelte` | `f/projects/help/helpCreateState.svelte.ts` | help-requests, sheets |
| `create.request-roles` | New request: who you need | `f/projects/help/HelpRolesStep.svelte`, `f/projects/help/CreateHelpRequest.svelte` | `f/projects/help/helpCreateState.svelte.ts` | help-requests, sheets |
| `create.request-check` | New request: check and publish | `f/projects/help/CreateHelpRequest.svelte` | `f/projects/help/helpCreateState.svelte.ts` | help-requests, sheets |
| `create.channel` | New channel | `f/projects/scopes/CreateScope.svelte` |  | scope-pictures, sheets |
| `create.community` | New community | `f/projects/scopes/CreateScope.svelte` |  | closed-communities, sheets |
| `create.pin` | Place it on the map | `c/location/PinOnMapSheet.svelte`, `c/location/PinOnMapButton.svelte` |  | places, sheets |

### Project

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `project.details` | Project page: Details | `f/projects/detail/ProjectDetail.svelte`, `f/projects/detail/ContextPanel.svelte`, `c/DetailTopTabs.svelte` | `f/projects/detail/detailState.svelte.ts` | projects, guests |
| `project.event` | Event page: Details | `f/projects/detail/ProjectDetail.svelte`, `f/projects/detail/ContextPanel.svelte` | `f/projects/detail/detailState.svelte.ts` | events, private-events |
| `project.take-part` | Project page: Take part | `f/projects/detail/ParticipationPanel.svelte`, `c/governance/PhaseStepper.svelte` | `f/projects/detail/detailState.svelte.ts` | governance |
| `project.commons` | Project page: Commons | `f/projects/assets/AssetsTab.svelte` | `f/projects/detail/detailState.svelte.ts` | borrow, sheets |
| `project.commons-manager` | Commons group’s page: Commons | `f/projects/assets/AssetsTab.svelte` | `f/projects/detail/detailState.svelte.ts` | borrow, sheets |
| `project.chat` | Project page: Chat | `f/projects/detail/ProjectChat.svelte`, `c/chat/ChatPanel.svelte` | `c/chat/chatState.svelte.ts` | public-chats, chat |
| `project.links` | Project page: Links | `f/projects/detail/LinksTab.svelte` | `f/projects/detail/linksState.svelte.ts` | links |
| `project.history` | Project page: History | `f/projects/detail/ProjectHistory.svelte`, `c/governance/HistoryTab.svelte` | `f/projects/detail/detailState.svelte.ts` | governance |
| `project.dock` | Project page’s bottom bar | `f/projects/detail/ProjectDock.svelte`, `f/projects/detail/JoinActions.svelte`, `c/DetailActionDock.svelte` | `f/projects/detail/detailState.svelte.ts` | projects |
| `project.dock-guest` | Project page’s bottom bar, signed out | `f/projects/detail/JoinActions.svelte`, `f/projects/detail/GuestShare.svelte` | `f/projects/detail/detailState.svelte.ts` | guests |
| `project.members` | People in a project | `f/projects/members/MembersPage.svelte`, `f/projects/members/ProjectMembers.svelte` | `f/projects/detail/detailState.svelte.ts` | projects, private-events, sheets |

**Popups and forms**

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `project.dock-more` | Project page’s ⋮ menu | `f/projects/detail/DockMore.svelte` |  | projects, edits |
| `project.update` | What’s new? | `c/overlay/UpdateSheet.svelte` |  | governance, sheets |
| `project.edit` | Propose an edit | `f/projects/detail/ProposeEditSheet.svelte`, `c/overlay/EditSheet.svelte` |  | edits, sheets |
| `project.invite` | Invite to a private event | `f/projects/detail/DetailShare.svelte`, `c/overlay/ShareSheet.svelte` | `f/projects/detail/detailState.svelte.ts` | private-events, sheets |
| `project.member-menu` | A member’s ⋮ menu | `f/projects/members/MemberRow.svelte` |  | private-events |
| `project.link` | Link a project: which one | `c/links/LinkComposer.svelte` |  | links, sheets |
| `project.link-why` | Link a project: why | `c/links/LinkComposer.svelte` |  | links, sheets |
| `project.qr-card` | Download a QR card | `f/projects/qrcard/QrCardSheet.svelte` |  | sheets |

### Take part

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `take-part.proposal` | Proposal phase: values | `f/projects/phases/ValuePhase.svelte`, `c/values/ValueCard.svelte` | `f/projects/detail/detailState.svelte.ts` | governance |
| `take-part.plan` | Plan phase | `f/projects/phases/PlanPhase.svelte`, `c/plans/PlanCard.svelte` | `f/projects/detail/detailState.svelte.ts` | governance |
| `take-part.activity` | Activity phase | `f/projects/phases/ActivityPhase.svelte`, `c/activities/ActivityCalendar.svelte`, `c/activities/ActivityAgenda.svelte`, `f/projects/phases/PastSessions.svelte` | `f/projects/phases/activitiesState.svelte.ts` | activities |
| `take-part.closed` | Closed | `f/projects/phases/ClosedSummary.svelte` | `f/projects/detail/detailState.svelte.ts` | convert, sheets |
| `take-part.dock` | Take part’s bottom bar | `f/projects/detail/ParticipationDock.svelte`, `c/governance/PhaseWorkToolbar.svelte`, `c/governance/VoteDock.svelte` | `f/projects/detail/detailState.svelte.ts` | governance |

**Popups and forms**

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `take-part.add-value` | Add value | `c/values/AddValueSheet.svelte` |  | governance, sheets |
| `take-part.about-value` | About a value | `c/values/ValueCard.svelte` |  | sheets |
| `take-part.add-menu` | The + Add menu | `c/governance/PhaseMenu.svelte`, `c/governance/AddMenu.svelte`, `f/projects/phases/takePartAdds.ts` |  | software, distribution, sheets |
| `take-part.move` | Where should this go next? | `c/governance/PhaseMoveSheet.svelte`, `f/projects/phases/PhaseChangeSection.svelte` | `f/projects/detail/detailState.svelte.ts` | governance, convert, sheets |
| `plan.kind` | What kind of plan? | `f/projects/phases/PlanPhase.svelte` | `f/projects/detail/detailState.svelte.ts` | governance, sheets |
| `plan.new-overview` | Making a plan: title and text | `c/plans/PlanWizard.svelte`, `c/plans/PlanWizardStep.svelte` | `domain/planForm.ts` | governance, sheets |
| `plan.new-type` | Making a plan: standard or software | `c/plans/PlanWizardStep.svelte`, `c/plans/PlanWizard.svelte` | `domain/planForm.ts` | software, sheets |
| `plan.new-repository` | Making a plan: the repository | `c/plans/PlanWizardStep.svelte`, `c/plans/PlanWizard.svelte` | `domain/planForm.ts` | software, sheets |
| `plan.new-place` | Making a plan: where | `c/plans/PlanPlace.svelte`, `c/plans/PlanWizard.svelte` | `domain/planForm.ts` | governance, sheets |
| `plan.new-requests` | Making a plan: does it take requests? | `c/plans/PlanWizardStep.svelte`, `c/plans/PlanWizard.svelte` | `domain/planForm.ts` | collective-requests, sheets |
| `plan.new-sharing` | Making a plan: how things are shared out | `c/plans/ShareRuleStep.svelte`, `c/plans/PlanWizard.svelte` | `domain/planForm.ts` | distribution, sheets |
| `plan.new-when` | Making a plan: when is it? | `c/plans/PlanWizardStep.svelte`, `c/plans/PlanWizard.svelte` | `domain/planForm.ts` | events, sheets |
| `plan.new-date` | Making a plan: which date | `c/plans/PlanWizardStep.svelte`, `c/plans/PlanWizard.svelte` | `domain/planForm.ts` | events, sheets |
| `plan.new-time` | Making a plan: start and finish | `c/plans/PlanWizardStep.svelte`, `c/plans/PlanWizard.svelte` | `domain/planForm.ts` | events, sheets |
| `plan.new-support` | Making a plan: what support it answers | `c/plans/PlanWizardStep.svelte`, `c/plans/PlanWizard.svelte` | `domain/planForm.ts` | governance, sheets |
| `plan.new-stages` | Making a plan: the stages | `c/plans/PlanStagesEditor.svelte`, `c/plans/PlanWizard.svelte` | `domain/planForm.ts` | governance, sheets |
| `plan.new-check` | Making a plan: check and propose | `c/plans/PlanReviewSummary.svelte`, `c/plans/PlanWizard.svelte` | `domain/planForm.ts` | governance, sheets |
| `plan.read` | Reading a plan | `c/plans/PlanSheet.svelte`, `c/plans/PlanDetails.svelte` |  | governance, sheets |
| `plan.question` | Voting on a plan: one question | `c/plans/PlanQuestion.svelte`, `c/plans/PlanSheet.svelte` |  | governance, sheets |
| `plan.vote` | Voting on a plan: No or Yes | `c/plans/PlanReview.svelte`, `c/plans/PlanSheet.svelte` |  | governance, undo-votes, sheets |
| `vote.dock-sheet` | Votes one after another | `c/governance/VoteDock.svelte`, `c/governance/VoteDecisionBody.svelte`, `c/governance/VoteTally.svelte`, `c/governance/VoteChoiceBar.svelte` |  | governance, undo-votes, sheets |
| `vote.history-sheet` | A decision in History | `c/governance/DecisionHistoryCard.svelte` |  | governance, sheets |

### Activities, software and requests

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `software.code` | Software project: Code | `f/projects/software/SoftwarePanel.svelte`, `f/projects/software/CodeAddDock.svelte` | `f/projects/software/softwareState.svelte.ts` | software, sheets |
| `service.requests` | Service: Requests | `f/projects/requests/RequestList.svelte`, `f/projects/requests/CollectiveRequests.svelte` | `f/projects/requests/serviceRequestsState.svelte.ts` | collective-requests, service-requests |

**Popups and forms**

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `activity.open` | An activity | `c/activities/ActivityCard.svelte`, `c/activities/ActivityRoles.svelte` | `f/projects/phases/activitiesState.svelte.ts` | activities, sheets |
| `activity.join-first` | Join first? | `f/projects/phases/JoinFirst.svelte` | `f/projects/phases/activitiesState.svelte.ts` | activities, sheets |
| `activity.safety` | Safety steps before joining | `c/activities/SafetyJoinSheet.svelte` |  | activity-safety, sheets |
| `activity.past` | A past activity: was it completed? | `c/activities/ActivityHistory.svelte`, `c/activities/HistoryRating.svelte` |  | activities, sheets |
| `activity.new-when` | New activity: name and time | `c/activities/ActivityWhenStep.svelte`, `c/activities/ActivityWizard.svelte`, `c/plans/PlanWizardShell.svelte` | `domain/activityForm.ts` | activities, sheets |
| `activity.new-where` | New activity: where | `c/activities/ActivityWhereStep.svelte`, `c/activities/ActivityWizard.svelte` | `domain/activityForm.ts` | activities, sheets |
| `activity.new-roles` | New activity: who’s needed | `c/activities/RolesEditor.svelte`, `c/activities/ActivityWizard.svelte`, `c/activities/SafetyEditor.svelte` | `domain/activityForm.ts` | activities, activity-safety, sheets |
| `activity.new-check` | New activity: check and add | `c/activities/ActivityReview.svelte`, `c/activities/ActivityWizard.svelte` | `domain/activityForm.ts` | activities, sheets |
| `software.new-pr` | Pull request: title | `f/projects/software/SoftwareWizard.svelte` | `f/projects/software/softwareState.svelte.ts` | software, sheets |
| `software.new-pr-link` | Pull request: number and address | `f/projects/software/SoftwareWizard.svelte` | `f/projects/software/softwareState.svelte.ts` | software, sheets |
| `software.new-pr-summary` | Pull request: summary | `f/projects/software/SoftwareWizard.svelte` | `f/projects/software/softwareState.svelte.ts` | software, sheets |
| `software.new-pr-check` | Pull request: check and propose | `f/projects/software/SoftwareWizard.svelte` | `f/projects/software/softwareState.svelte.ts` | software, sheets |
| `software.pr-vote` | Vote on a pull request | `f/projects/software/PullRequestSheet.svelte` | `f/projects/software/softwareState.svelte.ts` | software, sheets |
| `software.pr-merge` | Record the merge | `f/projects/software/PullRequestSheet.svelte` | `f/projects/software/softwareState.svelte.ts` | software, sheets |
| `software.mergers` | Who may merge | `f/projects/software/SoftwareWizard.svelte`, `f/projects/phases/PhaseChangeSection.svelte` | `f/projects/software/softwareState.svelte.ts` | software, sheets |
| `software.repository` | Replace the repository | `f/projects/software/SoftwareWizard.svelte`, `f/projects/phases/PhaseChangeSection.svelte` | `f/projects/software/softwareState.svelte.ts` | software, sheets |
| `service.new-request` | Request service | `f/projects/requests/RequestComposer.svelte` | `f/projects/requests/serviceRequestsState.svelte.ts` | collective-requests, sheets |
| `service.settings` | Request settings | `f/projects/requests/RequestSettingsSheet.svelte`, `f/projects/requests/ServiceSettings.svelte` | `f/projects/requests/serviceRequestsState.svelte.ts` | collective-requests, sheets |

### Commons

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `commons.things` | Commons | `f/assets/AssetsPage.svelte`, `f/assets/NetworkAssetsTab.svelte`, `c/assets/ThingFilters.svelte` |  | borrow, sheets |
| `commons.mine` | Commons: Mine | `f/assets/MineTab.svelte`, `f/assets/MineGiving.svelte` |  | borrow, sheets |
| `commons.funds` | Commons: Funds | `f/assets/NetworkFundsTab.svelte`, `c/assets/FundRows.svelte` |  | borrow, sheets |
| `commons.groups` | Commons: Groups | `f/assets/ManagersTab.svelte` |  | sheets |
| `commons.holders` | Commons: Holding bodies | `f/assets/HoldingBodiesTab.svelte`, `c/assets/HoldingBodyRow.svelte` |  | sheets |
| `commons.holder` | A holding body | `f/assets/HoldingBodyPage.svelte`, `f/assets/HoldingMoney.svelte`, `f/assets/HoldingKey.svelte`, `f/assets/OpenManager.svelte` |  | sheets |
| `commons.holder-pay` | How to pay a holding body | `f/assets/HoldingPay.svelte`, `c/assets/PayOptionsFields.svelte` |  | sheets |
| `commons.holder-insurance` | A holding body’s insurance | `f/assets/HoldingInsurance.svelte` |  | sheets |
| `commons.holder-purchasers` | Purchasers | `f/assets/HoldingPurchasers.svelte` |  | sheets |
| `commons.guide` | Set up a holding body | `f/assets/HoldingGuidePage.svelte` |  |  |
| `commons.apply` | Register a holding body | `f/assets/HoldingApplyForm.svelte` |  | sheets |
| `commons.borrow-for-project` | Borrow something: find it first | `f/borrow/BorrowFind.svelte`, `c/assets/AssetPicker.svelte`, `c/assets/AssetSearchList.svelte` |  | borrow, oddities, sheets |
| `distribution.produced` | Take part: Produced | `f/projects/distribution/StockCard.svelte`, `f/projects/distribution/ProducedAddDock.svelte`, `f/projects/distribution/StockRow.svelte` | `f/projects/distribution/stockState.svelte.ts` | distribution, sheets |

**Popups and forms**

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `commons.thing` | One thing in the commons | `c/assets/ThingSheet.svelte`, `f/projects/assets/CommonsItem.svelte` |  | borrow, sheets |
| `commons.borrow` | Borrow something | `f/borrow/BorrowSheet.svelte`, `f/borrow/BorrowHost.svelte`, `f/borrow/BorrowWho.svelte`, `f/borrow/BorrowDates.svelte` |  | borrow, oddities, sheets |
| `commons.asked` | Something asked for | `f/projects/assets/AskedSheet.svelte`, `f/projects/assets/AskedItem.svelte` | `f/projects/detail/detailState.svelte.ts` | borrow, sheets |
| `commons.hand-over` | Hand-over | `f/projects/assets/HandOverSheet.svelte`, `c/assets/HandOverTimeline.svelte` |  | borrow, sheets |
| `commons.gift` | Record a gift | `f/projects/assets/RecordGiftSheet.svelte` |  | borrow, sheets |
| `commons.start-fund` | Start a fund | `f/projects/assets/StartFundSheet.svelte` |  | sheets |
| `commons.payment` | Record a payment | `f/projects/assets/RecordPaymentSheet.svelte` |  | sheets |
| `commons.donate` | Donate: how much | `c/assets/DonateSheet.svelte`, `f/projects/assets/FundDonate.svelte`, `f/projects/assets/DonateHost.svelte`, `c/assets/DonateExtras.svelte` |  | sheets |
| `commons.donate-pay` | Donate: how to pay | `c/assets/DonatePay.svelte`, `c/assets/DonateSheet.svelte` |  | sheets |
| `commons.donate-thanks` | Donate: thanks | `c/assets/DonateShare.svelte`, `c/assets/DonateSheet.svelte` |  | sheets |
| `commons.how` | How sharing and funds work | `c/assets/CommonsHowSheet.svelte` |  | sheets |
| `distribution.new-batch` | Produced for distribution | `f/projects/distribution/BatchSheet.svelte`, `f/projects/distribution/BatchTerms.svelte`, `f/projects/distribution/FollowPick.svelte` |  | distribution, sheets |
| `distribution.batch-info` | One batch | `f/projects/distribution/BatchInfoSheet.svelte` |  | distribution, sheets |
| `distribution.list` | A batch’s list and hand-out | `f/projects/distribution/ItemSheet.svelte`, `f/projects/distribution/ShareQueue.svelte`, `f/projects/distribution/ShareYou.svelte` |  | distribution, sheets |
| `distribution.how-much` | How much did you take? | `f/projects/distribution/TakeDialog.svelte`, `f/projects/distribution/ItemSheet.svelte` |  | distribution, sheets |
| `distribution.dispute` | Say it didn’t happen? | `f/projects/distribution/ItemSheet.svelte` |  | distribution, sheets |

### Requests, threads and posts

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `request.details` | Request page: Details | `f/projects/help/HelpRequestDetail.svelte` | `f/projects/help/helpState.svelte.ts` | help-requests |
| `request.chat` | Request page: Chat | `f/projects/help/HelpRequestDetail.svelte`, `f/projects/detail/ProjectChat.svelte` | `f/projects/help/helpState.svelte.ts` | help-requests |
| `request.links` | Request page: Links | `f/projects/help/HelpRequestDetail.svelte`, `f/projects/detail/LinksTab.svelte` | `f/projects/help/helpState.svelte.ts` | links |
| `request.dock` | Request page’s bottom bar | `f/projects/help/HelpRolesDock.svelte` | `f/projects/help/helpState.svelte.ts` | help-requests |
| `thread.page` | Thread page | `f/projects/discussions/DiscussionPage.svelte`, `f/projects/discussions/ThreadOverview.svelte` | `f/projects/discussions/discussionState.svelte.ts` | threads |
| `post.page` | Post page | `f/projects/discussions/DiscussionPage.svelte`, `f/projects/discussions/PostHeader.svelte` | `f/projects/discussions/discussionState.svelte.ts` | threads |
| `thread.actions` | Thread and post buttons | `f/projects/discussions/DiscussionActions.svelte`, `f/projects/discussions/DiscussionTools.svelte` | `f/projects/discussions/discussionState.svelte.ts` | threads |
| `thread.comment` | A comment | `c/discussion/DiscussionComment.svelte`, `c/cards/CommentPills.svelte`, `c/discussion/CommentComposer.svelte` |  | threads |
| `post.comment` | One comment of a post | `f/projects/discussions/PostCommentView.svelte` | `f/projects/discussions/discussionState.svelte.ts` | threads |

**Popups and forms**

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `thread.sort-menu` | Sort comments | `f/projects/discussions/DiscussionTools.svelte`, `c/IconMenuButton.svelte` |  | threads |
| `thread.edit` | Edit a thread | `f/projects/discussions/EditSpace.svelte` | `f/projects/discussions/discussionState.svelte.ts` | edits, sheets |
| `post.edit` | Edit a post | `f/projects/discussions/EditSpace.svelte` | `f/projects/discussions/discussionState.svelte.ts` | edits, sheets |

### Channels, communities and Platform

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `channel.page` | Channel page | `f/projects/scopes/ScopePage.svelte`, `f/projects/scopes/ScopeHeader.svelte` | `f/projects/scopes/scopeState.svelte.ts` | scope-settings, discover |
| `channel.community` | Community page | `f/projects/scopes/ScopePage.svelte`, `f/projects/scopes/ScopeHeader.svelte` | `f/projects/scopes/scopeState.svelte.ts` | closed-communities |
| `channel.platform` | Platform page | `f/projects/scopes/ScopePage.svelte`, `f/projects/scopes/ScopeHeader.svelte`, `f/projects/scopes/PlatformSource.svelte` | `f/projects/scopes/scopeState.svelte.ts` | platform |
| `channel.settings-decisions` | Channel or community settings: Decisions | `f/projects/scopes/ScopeSettingsSheet.svelte`, `f/projects/scopes/ScopeDecisionCard.svelte` |  | scope-settings, sheets |
| `moderators.activity` | What moderators did | `c/board/BoardTabs.svelte`, `c/board/BoardActivity.svelte` | `f/projects/scopes/boardState.svelte.ts` | moderator-powers, moderator-merges, sheets |
| `moderators.urgent` | Urgent report | `f/urgent/UrgentPage.svelte`, `c/moderation/RemovedNote.svelte`, `c/moderation/CoveredNote.svelte`, `c/moderation/CoveredPage.svelte` | `f/urgent/urgentState.svelte.ts` | moderator-powers, sheets |

**Popups and forms**

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `channel.members` | A list of people | `c/overlay/PeopleSheet.svelte` |  | follows, sheets |
| `channel.invite` | Invite people to a private community | `f/projects/scopes/CommunityInvitePanel.svelte`, `c/IconPopoverMenu.svelte` | `f/projects/scopes/scopeState.svelte.ts` | closed-communities |
| `channel.join-with-invite` | Join with invite | `f/projects/scopes/CommunityInvitePanel.svelte` | `f/projects/scopes/scopeState.svelte.ts` | closed-communities, sheets |
| `channel.settings` | Channel or community settings | `f/projects/scopes/ScopeSettingsSheet.svelte`, `f/projects/scopes/ScopeSheetArt.svelte` |  | scope-settings, scope-pictures, sheets |
| `channel.who-decides` | Remove someone from a community | `f/projects/scopes/ScopeWhoDecides.svelte` |  | closed-communities, sheets |
| `channel.votes` | Votes in a channel or community | `f/projects/scopes/ScopeVoteSheet.svelte` |  | scope-pictures, sheets |
| `moderators.board` | Moderators | `c/board/PlatformBoardPanel.svelte`, `c/board/BoardRow.svelte` | `f/projects/scopes/boardState.svelte.ts` | platform, sheets |
| `moderators.decision` | A removal’s decision | `c/board/TakedownSheet.svelte` |  | moderator-powers, sheets |
| `moderators.ask` | Volunteer, withdraw or step down? | `c/board/BoardConfirmSheet.svelte` |  | platform, sheets |
| `moderators.step-down` | Step down as moderator | `c/board/BoardConfirmSheet.svelte` |  | platform, sheets |
| `moderators.how` | How moderators work | `c/board/BoardHowSheet.svelte` |  | sheets |
| `moderators.platform-votes` | Voting on #platform | `c/board/NetworkVoteSheet.svelte` |  | sheets |

### Map

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `map.panel` | Map | `f/map/MapPanel.svelte`, `f/map/MapHost.svelte`, `f/map/MapResults.svelte` | `f/map/panelState.svelte.ts` | map |
| `map.page` | Map, on its own address | `f/map/MapHost.svelte`, `f/map/MapPanel.svelte` | `f/map/panelState.svelte.ts` | map |

**Popups and forms**

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `map.filters` | Map filters | `f/map/MapFilterCapsule.svelte` | `f/map/panelState.svelte.ts` | map, sheets |
| `map.place` | Map: place and distance | `f/map/PlaceSheet.svelte`, `c/location/LocationPicker.svelte` | `f/map/panelState.svelte.ts` | map, place-search, sheets |
| `map.link-filters` | Links on the map | `f/map/LinksFilters.svelte`, `f/map/MapFilterCapsule.svelte` | `f/map/linksState.svelte.ts` | map, sheets |
| `map.pin` | A pin’s card | `f/map/MapPeek.svelte`, `f/map/MapTapped.svelte` | `f/map/panelState.svelte.ts` | map, sheets |
| `map.same-place` | Several things in one place | `f/map/MapSpot.svelte`, `f/map/MapTapped.svelte` | `f/map/panelState.svelte.ts` | map, sheets |
| `map.links-of` | A place’s links on the map | `f/map/LinksCard.svelte`, `f/map/LinksLayer.svelte` | `f/map/linksState.svelte.ts` | links, sheets |
| `map.directions` | Directions | `f/map/DirectionsSheet.svelte` |  | map, sheets |

### Messages and calls

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `messages.list` | Messages: Personal | `f/messages/MessagesPage.svelte` | `f/messages/inboxState.svelte.ts` | messages |
| `messages.public` | Messages: Public | `f/messages/PublicChatList.svelte` | `f/messages/publicState.svelte.ts` | public-chats |
| `messages.chat` | A chat | `f/messages/ConversationView.svelte`, `f/messages/ChatHeader.svelte`, `f/messages/DraftChatView.svelte`, `c/chat/ChatPanel.svelte` | `f/messages/inboxState.svelte.ts` | messages, chat |
| `messages.public-chat` | A project’s chat, in Messages | `f/messages/PublicChatView.svelte`, `c/chat/ChatPanel.svelte` | `f/messages/publicState.svelte.ts` | public-chats |
| `messages.new` | New message | `f/messages/NewMessagePage.svelte` |  | messages, sheets |
| `messages.about` | About a chat | `f/messages/ChatAboutPage.svelte` |  | messages |
| `messages.about-space` | About a project’s chat | `f/messages/ChatAboutPage.svelte` |  | public-chats |
| `call.screen` | A call | `f/calls/CallHost.svelte`, `c/calls/CallControls.svelte` | `f/calls/callSession.svelte.ts` | calls |

**Popups and forms**

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `messages.new-group` | New group: who | `f/messages/NewMessagePage.svelte` |  | messages, group-options, sheets |
| `messages.new-group-name` | New group: its name | `f/messages/NewGroupName.svelte` |  | messages, group-options, sheets |
| `messages.chat-menu` | A chat’s menu | `c/messages/ChatMenu.svelte`, `f/messages/ChatMenus.svelte` | `f/messages/inboxState.svelte.ts` | messages, group-options, sheets |
| `messages.leave-group` | Leave this group? | `c/messages/LeaveGroupDialog.svelte`, `f/messages/ChatMenus.svelte` | `f/messages/inboxState.svelte.ts` | group-options, delete-chat, sheets |
| `messages.delete-chat` | Delete this chat? | `c/messages/DeleteChatDialog.svelte`, `f/messages/ChatMenus.svelte` | `f/messages/inboxState.svelte.ts` | delete-chat, oddities, sheets |
| `messages.hide-chat` | Hide this chat? | `f/messages/ChatMenus.svelte` | `f/messages/inboxState.svelte.ts` | oddities, sheets |
| `messages.bubble-menu` | A message’s menu | `c/chat/BubbleMenu.svelte` |  | messages, message-reports |
| `messages.group-info` | Edit group, group info | `c/messages/GroupInfoSheet.svelte` |  | group-options, sheets |
| `messages.group-member-menu` | A group member’s ⋮ menu | `c/messages/GroupMemberRow.svelte` |  | group-options, sheets |
| `messages.save-copy` | Save a copy of chats | `c/messages/SaveCopySheet.svelte` |  | save-copy, sheets |
| `call.microphone` | Allow the microphone | `f/calls/MicPrimer.svelte` |  | sheets |

### Calendar, notifications and invites

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `calendar.week` | My calendar: week | `f/calendar/CalendarPage.svelte`, `c/calendar/WeekStrip.svelte` | `f/calendar/calendarState.svelte.ts` | rail |
| `calendar.month` | My calendar: month | `f/calendar/CalendarPage.svelte`, `c/calendar/MonthGrid.svelte` | `f/calendar/calendarState.svelte.ts` | rail |
| `notifications.page` | Notifications | `f/notifications/NotificationsPage.svelte`, `c/cards/NotificationCard.svelte` | `stores/notifications.svelte.ts` | notifications, follows, oddities |
| `invites.page` | Invites | `f/invites/InvitesPage.svelte` |  | private-events, closed-communities |

**Popups and forms**

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `calendar.go-to-month` | Go to a month | `c/calendar/MonthPicker.svelte` |  | sheets |
| `calendar.near-me` | What’s on near me | `c/calendar/NearSettingsSheet.svelte` |  | sheets |

### People

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `profile.page` | A person’s profile | `f/people/ProfileView.svelte`, `c/people/ProfileHero.svelte`, `f/projects/feed/ProfileFeed.svelte` | `f/people/blockState.svelte.ts` | follows |
| `profile.own` | Your own profile | `f/people/OwnProfile.svelte`, `f/people/ProfileView.svelte`, `f/people/FollowRequests.svelte` | `f/people/blockState.svelte.ts` | follows |
| `profile.bot-review` | Bot review | `f/people/BotReviewCard.svelte` | `f/people/trustState.svelte.ts` | bot-reviews, sheets |
| `profile.become-full` | Become a full member | `f/people/ProfileView.svelte` | `f/people/blockState.svelte.ts` |  |
| `people.page` | People | `f/people/PeoplePage.svelte` |  | people-lag |

**Popups and forms**

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `profile.edit` | Edit profile | `f/people/EditProfileSheet.svelte` | `f/people/profileEdit.svelte.ts` | follows, sheets |
| `profile.menu` | A profile’s ⋮ menu | `f/people/ProfileMenu.svelte` |  | bot-reviews |
| `profile.trust` | Trust | `f/people/TrustSheets.svelte` | `f/people/trustState.svelte.ts` | bot-reviews, sheets |
| `profile.mark-bot` | Mark as a possible bot? | `f/people/TrustSheets.svelte` | `f/people/trustState.svelte.ts` | bot-reviews, sheets |
| `profile.block` | Block someone | `f/people/BlockSheet.svelte`, `f/people/ProfileBlockSheet.svelte` | `f/people/blockState.svelte.ts` | sheets |
| `profile.report` | Report someone | `f/people/ReportPersonSheet.svelte`, `f/people/ProfileBlockSheet.svelte` | `f/people/blockState.svelte.ts` | delete-account, sheets |
| `profile.filters` | Filter a profile | `f/projects/feed/ProfileFeed.svelte` | `f/projects/feed/profileFeedState.svelte.ts` | follows, sheets |

### Network

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `network.page` | Network | `f/network/NetworkPage.svelte`, `c/network/NetworkOverview.svelte`, `f/network/PushRelays.svelte` |  |  |
| `network.this-device` | Network: This device | `f/network/DeviceStorageCard.svelte`, `f/network/StartSwitch.svelte` |  |  |
| `network.phone-storage` | Network: This device, on Android | `f/network/PhoneStorage.svelte` | `services/charging.ts` | sheets |
| `network.help` | Network: Help | `f/network/HelpTab.svelte`, `c/network/HelpCard.svelte`, `f/network/AdvancedServers.svelte` |  |  |

**Popups and forms**

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `network.phone-remove-copy` | Remove the copy? | `f/network/PhoneStorage.svelte` |  | sheets |
| `network.phone-limit` | Use at most | `f/network/LimitSheet.svelte` |  | sheets |
| `network.meeting-point` | Be a meeting point | `f/network/MeetingPointSheet.svelte` |  | sheets |
| `network.meeting-point-address` | Be a meeting point: address | `f/network/MeetingPointSheet.svelte` |  | sheets |
| `network.meeting-point-test` | Be a meeting point: test | `f/network/MeetingPointSheet.svelte` |  | sheets |
| `network.wake-phones` | Wake people’s phones | `f/network/WakePhonesSheet.svelte` |  | sheets |
| `network.pass-calls` | Pass calls on | `f/network/PassCallsSheet.svelte` |  | sheets |
| `network.pass-calls-address` | Pass calls on: address | `f/network/PassCallsSheet.svelte` |  | sheets |
| `network.pass-calls-test` | Pass calls on: test | `f/network/PassCallsSheet.svelte`, `c/network/ReachResult.svelte` |  | sheets |

### Settings

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `settings.page` | Settings: Profile | `f/settings/SettingsPage.svelte`, `f/settings/ProfileSettings.svelte` |  | accounts |
| `settings.my-qr` | My QR code | `f/settings/qr/QrPanel.svelte`, `f/settings/qr/MyCode.svelte` |  | sheets |
| `settings.scan` | Scan a QR code | `f/settings/qr/QrScan.svelte`, `f/settings/qr/QrPanel.svelte` |  | sheets |
| `settings.appearance` | Settings: Appearance | `f/settings/AppearanceSettings.svelte` |  | accounts |
| `settings.regional` | Settings: Regional | `f/settings/RegionalSettings.svelte` |  | regional |
| `settings.notifications` | Settings: Notifications | `f/settings/NotificationSettings.svelte`, `f/settings/PushSettings.svelte` |  | notifications |
| `settings.devices` | Settings: Devices | `f/settings/DeviceSettings.svelte` |  | devices |
| `settings.follow-requests` | Settings: Follow requests | `f/settings/FollowSettings.svelte` |  | follows, oddities, sheets |
| `settings.privacy` | Settings: Privacy | `f/settings/FollowSettings.svelte` |  | privacy, follows, calls-direct |
| `settings.blocked` | Settings: Blocked people | `f/settings/BlockedSettings.svelte` |  |  |
| `settings.account` | Settings: Account | `f/settings/AccountSettings.svelte` |  | accounts |
| `settings.rules` | Settings: Rules and privacy | `c/settings/RulesLinks.svelte`, `f/settings/SettingsPage.svelte` |  | delete-account |

**Popups and forms**

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `settings.username` | Username | `f/settings/ProfileSettings.svelte` |  | accounts, sheets |
| `settings.home-area` | Home area | `f/settings/ProfileSettings.svelte` |  | regional, sheets |
| `settings.about-you` | About you | `f/settings/ProfileSettings.svelte` |  | sheets |
| `settings.choice` | A setting with choices | `c/settings/SettingChoice.svelte` |  | sheets |
| `settings.language` | Language | `c/language/LanguagePicker.svelte` |  | sheets |
| `settings.timezone` | Display timezone | `f/settings/TimezoneSetting.svelte` |  | sheets |
| `settings.region-place` | Starting place | `f/settings/RegionalSettings.svelte`, `c/settings/SettingPanel.svelte` |  | regional, sheets |
| `settings.region-distance` | Default distance | `f/settings/RegionalSettings.svelte` |  | regional, sheets |
| `settings.remove-device` | Remove a device | `f/settings/RemoveDevice.svelte` |  | devices, sheets |
| `settings.key` | Your key | `f/settings/AccountSettings.svelte` |  | accounts, sheets |
| `settings.passkey` | Passkey | `f/settings/AccountSettings.svelte` |  | accounts, sheets |
| `settings.sign-out` | Sign out | `f/settings/AccountSettings.svelte` |  | accounts, sheets |
| `settings.delete-account` | Delete account | `f/settings/AccountSettings.svelte`, `c/account/LeaveSummary.svelte` |  | sheets |
| `settings.deleting` | Deleting the account | `c/account/DeletingScreen.svelte`, `f/account/DeletingHost.svelte` | `f/account/deleting.svelte.ts` | delete-account, sheets |

### About and feedback

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `about.page` | About: Why | `f/about/AboutPage.svelte`, `f/about/GetTheApp.svelte` | `f/about/aboutContent.ts` |  |
| `about.how` | About: How it works | `f/about/AboutPage.svelte` | `f/about/aboutContent.ts` |  |
| `about.decisions` | About: Decisions | `f/about/AboutPage.svelte` | `f/about/aboutContent.ts` |  |
| `about.network` | About: The network | `f/about/AboutPage.svelte` | `f/about/aboutContent.ts` |  |
| `about.privacy` | Privacy policy | `f/legal/PrivacyPage.svelte`, `f/legal/LegalPage.svelte` | `f/legal/privacy.ts` | delete-account |
| `about.child-safety` | Child safety rules | `f/legal/ChildSafetyPage.svelte`, `f/legal/LegalPage.svelte` | `f/legal/childSafety.ts` | delete-account |
| `about.agreement` | Community agreement | `f/legal/AgreementPage.svelte`, `c/account/CommunityAgreement.svelte` | `domain/agreement.ts` | delete-account |
| `feedback.list` | Feedback | `f/feedback/FeedbackPage.svelte` | `f/feedback/feedbackState.svelte.ts` |  |
| `feedback.item` | One piece of feedback | `f/feedback/FeedbackItemPage.svelte` | `f/feedback/feedbackItemState.svelte.ts` |  |

**Popups and forms**

| Id | Name | Component, and its parts | State | Browser test |
| --- | --- | --- | --- | --- |
| `feedback.new` | Add feedback | `c/feedback/FeedbackComposeSheet.svelte` |  | sheets |

### Shared frames

- `c/overlay/OverlaySheet.svelte`: the frame of every sheet
- `c/overlay/StepButtons.svelte`: the Back and Next buttons of every form
- `c/create/CreateSheet.svelte`: the frame of every form behind the + button
- `c/overlay/EditSheet.svelte`: the frame of Propose an edit
- `c/plans/PlanWizardShell.svelte`: the frame of New activity and the software forms
- `c/settings/SettingPanel.svelte`: the frame of the small sheets in Settings
- `c/governance/VoteChoiceBar.svelte`: the No and Yes of every vote
- `c/IconMenuButton.svelte`: the button and frame of Sort comments
- `c/IconPopoverMenu.svelte`: the button and frame of the invite popups

<!-- MAP:END -->

<!-- INVENTORY:START (generated by scripts/ux-map.py; do not edit by hand) -->

## Inventory

### Routes

| URL | Page file | Mounts |
| --- | --- | --- |
| `/` | `ui/src/routes/+page.svelte` | `account/LockScreenOffer`, `account/NotifyOffer`, `account/PasskeyOffer`, `projects/feed/ProjectFeed` |
| `/about` | `ui/src/routes/about/+page.svelte` | `about/AboutPage` |
| `/agreement` | `ui/src/routes/agreement/+page.svelte` | `legal/AgreementPage` |
| `/assets` | `ui/src/routes/assets/+page.svelte` | `account/AccountGate`, `assets/AssetsPage` |
| `/assets/bodies/[id]` | `ui/src/routes/assets/bodies/[id]/+page.svelte` | `account/AccountGate`, `assets/HoldingBodyPage`, `projects/scopes/ScopeTagsStep` |
| `/assets/guide` | `ui/src/routes/assets/guide/+page.svelte` | `account/AccountGate`, `assets/HoldingGuidePage` |
| `/calendar` | `ui/src/routes/calendar/+page.svelte` | `account/AccountGate`, `calendar/CalendarPage` |
| `/channels/[slug]` | `ui/src/routes/channels/[slug]/+page.svelte` | `account/AccountGate`, `projects/scopes/ScopePage` |
| `/child-safety` | `ui/src/routes/child-safety/+page.svelte` | `legal/ChildSafetyPage` |
| `/communities/[slug]` | `ui/src/routes/communities/[slug]/+page.svelte` | `account/AccountGate`, `projects/scopes/ScopePage` |
| `/create/channel` | `ui/src/routes/create/channel/+page.svelte` | `account/AccountGate`, `projects/scopes/CreateScope` |
| `/create/community` | `ui/src/routes/create/community/+page.svelte` | `account/AccountGate`, `projects/scopes/CreateScope` |
| `/create/event` | `ui/src/routes/create/event/+page.svelte` | `account/AccountGate`, `projects/create/CreateEvent` |
| `/create/help-request` | `ui/src/routes/create/help-request/+page.svelte` | `account/AccountGate`, `projects/help/CreateHelpRequest` |
| `/create/post` | `ui/src/routes/create/post/+page.svelte` | `account/AccountGate`, `projects/discussions/CreatePost` |
| `/create/project` | `ui/src/routes/create/project/+page.svelte` | `account/AccountGate`, `projects/create/CreateProject` |
| `/create/thread` | `ui/src/routes/create/thread/+page.svelte` | `account/AccountGate`, `projects/discussions/CreateThread` |
| `/delete-account` | `ui/src/routes/delete-account/+page.svelte` | `account/DeleteAccountPage` |
| `/events/[id]` | `ui/src/routes/events/[id]/+page.svelte` | `account/AccountGate`, `projects/detail/ProjectDetail` |
| `/feedback` | `ui/src/routes/feedback/+page.svelte` | `account/AccountGate`, `feedback/FeedbackPage` |
| `/feedback/[id]` | `ui/src/routes/feedback/[id]/+page.svelte` | `account/AccountGate`, `feedback/FeedbackItemPage` |
| `/help-requests/[id]` | `ui/src/routes/help-requests/[id]/+page.svelte` | `account/AccountGate`, `projects/help/HelpRequestDetail` |
| `/invites` | `ui/src/routes/invites/+page.svelte` | `account/AccountGate`, `invites/InvitesPage` |
| `/link-device` | `ui/src/routes/link-device/+page.svelte` | `settings/link/LinkDevicePage` |
| `/map` | `ui/src/routes/map/+page.svelte` | `map/MapHost` |
| `/messages` | `ui/src/routes/messages/+page.svelte` | `account/AccountGate`, `messages/MessagesPage`, `projects/members/ProjectMembers` |
| `/network` | `ui/src/routes/network/+page.svelte` | `network/NetworkPage` |
| `/notifications` | `ui/src/routes/notifications/+page.svelte` | `account/AccountGate`, `notifications/NotificationsPage` |
| `/onboarding` | `ui/src/routes/onboarding/+page.svelte` | `account/OnboardingPage` |
| `/people` | `ui/src/routes/people/+page.svelte` | `account/AccountGate`, `people/PeoplePage` |
| `/platform` | `ui/src/routes/platform/+page.svelte` | `account/AccountGate`, `projects/scopes/ScopePage` |
| `/posts/[id]` | `ui/src/routes/posts/[id]/+page.svelte` | `account/AccountGate`, `projects/discussions/DiscussionPage` |
| `/privacy` | `ui/src/routes/privacy/+page.svelte` | `legal/PrivacyPage` |
| `/profile` | `ui/src/routes/profile/+page.svelte` | `account/AccountGate`, `people/OwnProfile`, `projects/feed/ProfileFeed` |
| `/profile/[agent]` | `ui/src/routes/profile/[agent]/+page.svelte` | `account/AccountGate`, `people/ProfileView`, `projects/feed/ProfileFeed` |
| `/projects/[id]` | `ui/src/routes/projects/[id]/+page.svelte` | `account/AccountGate`, `projects/detail/ProjectDetail` |
| `/search` | `ui/src/routes/search/+page.svelte` | `search/SearchPage` |
| `/settings` | `ui/src/routes/settings/+page.svelte` | `account/AccountGate`, `settings/SettingsPage` |
| `/threads/[id]` | `ui/src/routes/threads/[id]/+page.svelte` | `account/AccountGate`, `projects/discussions/DiscussionPage` |
| `/urgent` | `ui/src/routes/urgent/+page.svelte` | `account/AccountGate`, `urgent/UrgentPage` |

### Components

#### `ui/src/lib/components/`

- `BackButton.svelte`: The round floating back button of the detail dock (ADR 0099) and the comment bar (ADR 0100).
- `CopyKey.svelte`: A key or code with a copy button (settings, devices).
- `DetailActionDock.svelte`: web's DetailActionDock: a detail page's action bar. While `active` it moves into the app shell so it can stick to the bottom (phones) or float over t…
- `DetailTopTabs.svelte`: web's DetailTopTabs. `available` lists the tabs built so far (M3–M5 add the rest).
- `IconMenuButton.svelte`: web's IconMenuButton: an icon trigger opening a small radio menu. The menu is fixed- positioned under the trigger (flipping above near the bottom edg…
- `IconPopoverMenu.svelte`: web's IconPopoverMenu: an icon button that opens a small panel beside it.
- `InfiniteSentinel.svelte`: web's InfiniteFeedSentinel: asks for more when it scrolls within 240px of view.
- `PersonChip.svelte`: One person in the People list (Screen Review §2, owner 2026-11-18):
- `PhraseGrid.svelte`: The 24 recovery words in a numbered grid.
- `PillChoice.svelte`: One choice out of several, as soft pills that wrap whole (Polish Pass mockups, 2026-11-16):
- `RoundPlusButton.svelte`: web's RoundPlusButton: a round "+" with an optional label ("Vote", "Add update").
- `SegmentedChoice.svelte`: One choice out of a few, as a soft segmented pill (ADR 0102):
- `StanceChip.svelte`: The middle of a detail dock (ADR 0125): your stance and the support %. Outlined before you vote (Support / Oppose sit in a row above it); green, or r…
- `StatusPill.svelte`: A small coloured status label (stage, state).

#### `ui/src/lib/components/account/`

- `CommunityAgreement.svelte`: The community agreement's points, numbered (ADR 0133), for sign-up and About.
- `DeletingScreen.svelte`: Deleting an account, over the whole app: what is done, what is going on, and what couldn't be reached (docs/mockups/store-ready.html).
- `JoinTicks.svelte`: The two ticks before joining, or before the first log-in on a device:
- `LeaveDialogs.svelte`: Signing out of the app (ADR 0092): the wait until other computers hold the account, and the warning before leaving without that.
- `LeaveSummary.svelte`: What deactivating takes away and what stays on the network (ADR 0133, approved mockup):
- `SignInPrompt.svelte`: "Sign in to take part" (owner's drawing 6, 29 Dec 2026; ADR 0204):

#### `ui/src/lib/components/activities/`

- `ActivityAgenda.svelte`: web's ActivityAgendaList: upcoming activities as agenda rows grouped by day.
- `ActivityCalendar.svelte`: web's ProjectActivityCalendarCard: a month of days with activity bars (an event's plan days marked), and Add activity.
- `ActivityCard.svelte`: web's CollapsibleActivityCard in agenda mode:
- `ActivityHistory.svelte`: web's ActivityHistorySection: past rows with their completion badge and rating; the sheet adds your follow-up (check-in, rating) and the community's.…
- `ActivityReview.svelte`: Step 4 (Activity creation mockup §4): each answer with Edit, like plans, and the optional note for people coming.
- `ActivityRoles.svelte`: An opened activity's roles (Feed Headers and Activity Phase §3):
- `ActivityWhenStep.svelte`: Step 1 (Activity creation mockup v2): the name, a month calendar and two time wheels.
- `ActivityWhereStep.svelte`: Step 2 (Activity creation mockup): the plan's place first, somewhere else, or online; then which plan stage it is part of, as taps.
- `ActivityWizard.svelte`: Creating an activity in four steps (Activity creation mockup, owner 2026-11-25):
- `HistoryRating.svelte`: web's HistoryRatingComposer (flat): your saved stars and comment, or the 1–5 editor.
- `MiniCalendar.svelte`: A small month calendar (Activity creation mockup v2):
- `RolesEditor.svelte`: web's ProjectActivityRolesEditor: one row per role, with an optional suggested person.
- `SafetyEditor.svelte`: The organiser's one optional switch on "Who's needed?" (approved drawing, 23 Dec 2026; ADR 0170):
- `SafetyJoinSheet.svelte`: Before joining an activity with safety steps (approved drawing, 23 Dec 2026; ADR 0170):
- `TimeWheel.svelte`: A scroll wheel for a time (Activity creation mockup v2):

#### `ui/src/lib/components/assets/`

- `AssetPicker.svelte`: Choose assets and how many from one asset management project (mockup "Request").
- `AssetSearchList.svelte`: Search every asset on the network (approved mockup "Request", "Search the whole commons"):
- `CategoryIcon.svelte`: One picture per kind of commons item, so a list is quick to scan (drawing "Links and commons, tidied", owner 23 Dec 2026).
- `CommonsHowSheet.svelte`: What the empty commons pages open (approved drawing "First pages in the commons", 23 Dec 2026):
- `DonateExtras.svelte`: The Donate sheet's choice (approved mockup "Donate"):
- `DonatePay.svelte`: The Donate sheet's second step (ADR 0158):
- `DonateShare.svelte`: The Donate sheet's last steps (owner, 23 Dec 2026):
- `DonateSheet.svelte`: Donate to a fund (ADR 0139, approved mockup "Donate", 3 Dec):
- `FundRows.svelte`: Funds as rows: title, use, deadline and a bar coloured by how full it is. `recordable` names the holding bodies you buy for: their funds get "Record…
- `GettingChoice.svelte`: "Getting it there" on a request (LAUNCH A3):
- `HandOverTimeline.svelte`: A request's hand-over steps (approved mockup "Handover", 3 Dec):
- `HoldingBodyRow.svelte`: One holding body in the Assets › Holding bodies list (approved mockup, 3 Dec).
- `OverdueWarning.svelte`: A borrower's loans still out past their return date:
- `PayOptionsFields.svelte`: A holding body's ways to be paid (owner, 8 Dec):
- `RequestRows.svelte`: Requests to use assets: what, when, and Vote while one is open. The whole row opens the thing with its vote (owner, 29 Dec 2026), or the hand-over on…
- `StandingDot.svelte`: A holding body's standing as a coloured dot and a word.
- `ThingAbout.svelte`: What one commons item is: its photo and description, how many there are, then who manages it and who legally holds it, each opening its own page.
- `ThingFilters.svelte`: Search, and one tap a filter: only kinds that are here, and whether it is free now. The two can be on together; All clears both.
- `ThingPic.svelte`: A commons item's own photo, or the picture for its kind while it has none (approved drawing "A project's Commons tab", 24 Dec 2026).
- `ThingRows.svelte`: Commons items as rows: its photo or its kind's picture, its name, who keeps it (on the network's list) or how its description starts, and in words wh…
- `ThingSheet.svelte`: One commons item's details, over the list it was tapped in (owner, 23 Dec 2026:

#### `ui/src/lib/components/board/`

- `BoardActivity.svelte`: The Moderators sheet's Activity tab (Moderator powers drawings §4, ADR 0184):
- `BoardConfirmSheet.svelte`: One question before volunteering, withdrawing or stepping down (Platform and Moderators mockups §3), with this week's real numbers, so nobody joins o…
- `BoardHowSheet.svelte`: How moderators work (Platform and Moderators mockups §3):
- `BoardRow.svelte`: One person on the Moderators sheet (mockup approved 2026-11-19):
- `BoardTabs.svelte`: The Moderators sheet's People | Activity row (ADR 0184).
- `NetworkVoteSheet.svelte`: What a network vote is (Platform and Moderators mockups §1, §4; ADR 0095):
- `PlatformBoardPanel.svelte`: The Moderators sheet (Platform and Moderators mockups §2, ADR 0095):
- `TakedownSheet.svelte`: One removal's decision (ADR 0184): who, why, when, and whether moderators are putting it back. Moderators vote on that here; more than half of them p…

#### `ui/src/lib/components/calendar/`

- `CalendarItem.svelte`: One thing on a calendar day: its time, what and where; the tapped one outlined with its actions (open its page, add it to the phone's calendar).
- `DayCard.svelte`: Under the month (approved mockup): the chosen day's things as short rows, each with its kind's colour; a row opens its page.
- `MonthGrid.svelte`: The whole month (approved mockup "Month", 18 Dec):
- `MonthPicker.svelte`: Any month of any year: the year with arrows, then its twelve months.
- `NearSettingsSheet.svelte`: What "near me" adds to your calendar (ADR 0155):
- `NearToggle.svelte`: "Show what's on near me" as the mockup draws it:
- `Pager.svelte`: Pages that slide sideways (owner, 23 Dec 2026):
- `WeekStrip.svelte`: Seven days with dots under the busy ones; swipe or the arrows slide to another week.

#### `ui/src/lib/components/calls/`

- `CallControls.svelte`: The call screen's buttons, ported from web/src/lib/calls/CallHost.svelte:

#### `ui/src/lib/components/cards/`

- `CardFacts.svelte`: A feed card's when and where (owner, 2026-11-15):
- `CommentActivityCard.svelte`: A comment in a feed (ADR 0107), as a reply thread (Comment vs Quote Cards, option D; owner, 1 Dec):
- `CommentPills.svelte`: A comment's actions, the same soft pills as its thread's or post's own row (owner, 2026-11-24):
- `EventCard.svelte`: web's public-feed EventCard (styles/cards.css, `.event-card`).
- `FactLine.svelte`: A when or where line under a detail page's title:
- `FeedActions.svelte`: A feed row's action row: the votes (the slot), comments, members, Share, as the same soft pills the item's own page shows under it (owner, 2026-11-24…
- `FeedCardTop.svelte`: web's FeedCardTop with TagList (plain): tags left (3 on desktop, 1 on phones; "+N" opens web's ScopeSheet with them all), the stage right, with web's…
- `FeedSurface.svelte`: web's FeedSurface: one feed row; the whole row links to `href`.
- `FoldedText.svelte`: A long text that folds after about six lines, with "Show more" (Plan, Phase and Feedback Screens, 1).
- `FundLine.svelte`: A feed card's fund under way: the shared fund row in its own soft box.
- `FundRow.svelte`: A fund, drawn the same everywhere (owner, 23 Dec 2026, mockup "Funds" option B):
- `HelpRequestCard.svelte`: web's public-feed HelpRequestCard (styles/cards.css, `.help-request-card`):
- `LinkedPostBody.svelte`: web's LinkedPostBody: a post's body with its URLs and app paths as links. A post ending with a link to something in the app shows it as a quoted card…
- `NextSession.svelte`: A card's next planned activity as a date tile (feed card facts option C, owner 2026-12-02):
- `NotificationCard.svelte`: web's inbox NotificationCard as drawn (Remaining Screens §2):
- `PersonalPostCard.svelte`: web's PersonalPostCard (personal feed and profiles, ADR 0070):
- `PersonalSpaceCard.svelte`: A personal-feed item (Home's people you follow, a profile):
- `PostPhotos.svelte`: A post's photos (ADR 0101): up to ten, the first four in a rounded grid under its text and "+N" on the fourth when there are more (Twitter's layout,…
- `PrivateMark.svelte`: web's PrivateMark: lock + "Private" for items only invited people or members can see.
- `ProjectActivityCard.svelte`: web's `ProjectActivityCard`: an upcoming project activity in the Region feed. The wrapper carries the ported styles' root class (web's were scoped to…
- `ProjectCard.svelte`: web's public-feed ProjectCard (classes styled by styles/cards.css, `.project-card`).
- `QuotedCard.svelte`: The quoted card under a quote post's words (Owner Notes Mockups §6), drawn like the card under a comment on a profile (`CommentActivityCard`).
- `QuotedFund.svelte`: A fund shared in a post (owner, 23 Dec 2026:
- `RepositoryRow.svelte`: A software space's site on its card (owner, 1 Dec, mockup option C):
- `SignalStrip.svelte`: web's VoteStrip in signals mode: ▲ support · favorability % · ▼ oppose. Clicking your current stance withdraws it. Counts update at once and roll bac…
- `SpaceCard.svelte`: web's PublicFeedCard: the card for a space's mode (project, event, help request, thread).
- `SpaceGlyph.svelte`: The small square that names a space on a comment or quoted card:
- `ThreadCard.svelte`: web's public-feed ThreadCard (ADR 0070): its channel and community tags, the title, the body, votes and comments. web's ⋮ report menu comes with mode…
- `VoteStrip.svelte`: web's VoteStrip in votes mode: ▲ count ▼. A help request's votes are its Support/Oppose signals (ADR 0067), so the count is support minus opposition;…

#### `ui/src/lib/components/chat/`

- `AttachButtons.svelte`: web LiveChatPanel's "Add a photo" and "Add a file" buttons and their file inputs.
- `BubbleMenu.svelte`: web LiveChatPanel's bubble menu: profile, reply, copy, pin, edit and delete your own, and in a space's chat Report and the open report's votes (ADR 0…
- `ChatBubble.svelte`: One message of web's LiveChatPanel (text, photos and files, reply quote, time, read receipt, hover reply), with web's "Removed for …" and serious-har…
- `ChatComposer.svelte`: web LiveChatPanel's composer card: the reply bar, photos and files to send, the growing textarea and Send.
- `ChatEmpty.svelte`: A chat with no messages: its empty line, or the loading mark (no copy yet).
- `ChatNote.svelte`: web's centred chat lines: a finished call ("Voice call · 4:12", ADR 0051), a leave ("<name> left the group."), or where one of the two deleted the ch…
- `ChatPanel.svelte`: web's LiveChatPanel for text chats (ADR 0038, 0049; reports:
- `ChatReportComposer.svelte`: web LiveChatPanel's ReportComposerModal for the message picked in the bubble menu.
- `ChatTop.svelte`: The top of a long chat (ADR 0171): older messages on their way, a way to ask again if they didn't come, and the start once it is reached.
- `FoldedLine.svelte`: Something from a person you blocked, folded away until you choose Show (ADR 0133).
- `MentionMenu.svelte`: web's MentionMenu: names matching the "@…" being typed, above the composer, nearest first. Names aren't unique here, so a name shown twice carries it…

#### `ui/src/lib/components/create/`

- `ChoiceRows.svelte`: One choice out of a few as tappable rows (Edit, Plan and Meetup mockups, owner 2026-11-24:
- `CreatePreview.svelte`: The last step of a create flow (Polish Pass mockups, 2026-11-16):
- `CreateSheet.svelte`: web's CreateFlowLayout + CreateWizard (Polish Pass mockups, 2026-11-16):
- `EventAudiencePanel.svelte`: web's CreateEventVisibilityPanel: the Audience step, or the Control step for a private event (ADR 0061, 0069).
- `EventPlanStep.svelte`: web's create-event Plan step for organizer-controlled private events:
- `InviteList.svelte`: A private event's guests (Polish Pass mockups, 2026-11-16):
- `LocationIntent.svelte`: web's CreateLocationIntent, with web's LocationPicker for a physical place (ADR 0080).
- `MeetupSchedule.svelte`: A meetup's "How do you meet?" (Edit, Plan and Meetup mockups §C, ADR 0119):
- `PeoplePicker.svelte`: web's CreateEventAudienceSelector for people:
- `PolicyNotice.svelte`: web's DirectUsePolicyNotice (`context="event"` on the create-event page, `variant= "request"` on the help-request one), as one chip that opens the fu…
- `RequiredLabel.svelte`: web's RequiredFieldLabel: the label text plus a "*" (read out as "required").

#### `ui/src/lib/components/detail/`

- `DetailFacts.svelte`: A detail page's facts card: its `FactRow`s, grouped (Detail Pages Cleanup §3).
- `FactIcon.svelte`: The 20px line icons of a detail page's facts card.
- `FactRow.svelte`: One row of a detail page's facts card (Detail Pages Cleanup §3):
- `PlaceFact.svelte`: A detail page's place as a facts row that opens the app's map on it; "online" stays a plain row (Detail Pages Cleanup §3).

#### `ui/src/lib/components/discussion/`

- `CommentComposer.svelte`: web's CommentComposer: a growing textarea (Enter sends, Shift+Enter breaks the line) with a send button once there is text, and web's @mention menu;…
- `DiscussionComment.svelte`: web's DiscussionComment: author and time (the row folds the comment and its replies), the body (or web's "Removed for …" and serious-harm reveal, ADR…
- `DiscussionPanel.svelte`: web's DiscussionPanel: the comment composer and the comments, top-level ones in the chosen order (ADR 0070). On phones the composer is a floating bar…

#### `ui/src/lib/components/empty/`

- `EmptyState.svelte`: An empty feed or list (Scope Filters mockups §2):
- `FeedEnd.svelte`: The end of a feed or list (Scope Filters mockups §2c).

#### `ui/src/lib/components/feedback/`

- `FeedbackCard.svelte`: web's FeedbackCard: kind icon (in a tinted square), title, kind and age, and web's percentage vote strip; the row opens the detail sheet.
- `FeedbackComposeSheet.svelte`: web's FeedbackComposeSheet: type, title, description.
- `FeedbackVoteStrip.svelte`: web's FeedbackVoteStrip: ▲ support · approval % · ▼ oppose; your vote again clears it.

#### `ui/src/lib/components/governance/`

- `AddMenu.svelte`: The dock's one green add action (owner-approved mockup, 2026-11-26:
- `AnswerPair.svelte`: The one way to say yes or no (ADR 0190): no first, yes second, two pills with a gap. A `vote` looks the same on both sides and marks your answer with…
- `DecisionHistoryCard.svelte`: web's DecisionHistoryCard: a decision's status, requirement, tally and author; it opens the decision's vote sheet (open ones can still be voted). A p…
- `DetailPhaseContext.svelte`: web's DetailPhaseContext: kicker, phase title and the summary's first sentence. ADR 0099: one line under the progress line, "Phase 2 of 5 · Productio…
- `HeldVoteBar.svelte`: The bar a vote waits behind for five seconds, with Undo; and a vote that didn't go through, with Try again (ADR 0190).
- `HistoryTab.svelte`: web's ProjectHistoryTab / EventHistoryTab:
- `PhaseMenu.svelte`: web's PhaseMenu: every phase move behind one button, so the bar keeps one clear work action.
- `PhaseMoveSheet.svelte`: "Advance to Activity", "Return to Proposal", "Close project".
- `PhaseStepper.svelte`: web's DetailPhaseStepper: the project's phases, earlier ones complete, the current one marked.
- `PhaseWorkToolbar.svelte`: web's PhaseWorkToolbar: a phase's work actions ("Add plan") and the Phase ▾ menu, moved into the Take part dock (`#detail-participation-actions`). Th…
- `VoteChoiceBar.svelte`: web's VoteChoiceBar: No, then Yes, neither side pushed (ADR 0190). Until the decision is made tapping the other side changes your vote, and a line sa…
- `VoteDecisionBody.svelte`: The one vote sheet's body (owner, 2026-11-18):
- `VoteDock.svelte`: web's VoteDockControl: a row above the action dock (ADR 0125: what is up for a vote, how many, ›) opening the full vote sheet that walks through open…
- `VoteKicker.svelte`: The vote sheet's top line (owner, 2026-11-18):
- `VoteTally.svelte`: One thin bar towards the 66% mark and one line under it (owner, 2026-11-18).

#### `ui/src/lib/components/icons/`

- `AvatarBadge.svelte`: Ported from web's AvatarBadge: the picture, or initials when there is none.
- `CountBadge.svelte`: The red unread-count bubble on nav icons.
- `GroupsIcon.svelte`: The groups (several people) glyph.
- `KindGlyph.svelte`: A kind's symbol (the map pins' and feed cards' shared set), in `currentColor`.
- `ScopeGlyph.svelte`: A scope's uploaded picture at icon size, or its standard icon when it has none.
- `SurfaceIcon.svelte`: Feed Headers mockup: a project's cube in a feed row.
- `ToolbarIcon.svelte`: Same icons and sizes as web's FeedToolbarIcon.

#### `ui/src/lib/components/language/`

- `LanguagePicker.svelte`: The language picker for people who may not be signed in (ADR 0114):

#### `ui/src/lib/components/links/`

- `LinkCard.svelte`: A linked (or past) project as one row (Polish Pass mockups, 2026-11-16):
- `LinkComposer.svelte`: web's link composer (in DetailLinkRequestsSection) in the create flows' look (Owner Notes Mockups §5):
- `LinkRequestsSection.svelte`: web's DetailLinkRequestsSection: open link votes, each one card; both projects must approve. Nothing shows while none are open.
- `LinkVoteCard.svelte`: One open link vote as a single card (Polish Pass mockups, 2026-11-16):
- `LinksPast.svelte`: web's Past links and Past link votes as one fold (Polish Pass mockups §6):
- `LinksSection.svelte`: What a space is linked to, one row a place (drawing "Links and commons, tidied", 23 Dec 2026).

#### `ui/src/lib/components/loading/`

- `ConnectionError.svelte`: Can't reach the network, after the quiet retries (option B, owner 2026-12-02):
- `Loading.svelte`: The app's logo pulsing over three dots (drawing A, owner, 28 Dec 2026):
- `OpeningScreen.svelte`: Owner's fix 3c (option A), without the status line (owner, 2026-12-15):
- `PageGate.svelte`: Keeps a page (or a tab) out of sight, under the loading animation, until all of it is here (ADR 0205).
- `TabGate.svelte`: A page's tabs: one opened for the first time stays out of sight, under the loading animation, until all of it is here (ADR 0205). With the page itsel…

#### `ui/src/lib/components/location/`

- `LocationPicker.svelte`: web's LocationPicker (ADR 0080); typed names get a spot, or one placed by hand on a map.
- `PinOnMapButton.svelte`: Under the place search: place the spot by hand on the map (owner, 2026-12-15). The map's own place filters leave it out.
- `PinOnMapSheet.svelte`: "Place it on the map" (owner, 2026-12-15):
- `PlaceModeRow.svelte`: The Physical · Online · TBD chips above a place search (LocationPicker).
- `PlaceQuickPicks.svelte`: Suggested places under a place search (your home area, recent places; LocationPicker).
- `PlaceSearchButton.svelte`: The magnifier at the end of a place field:

#### `ui/src/lib/components/map/`

- `MapDiscoveryCard.svelte`: web's `components/cards/map/MapDiscoveryCard.svelte`:
- `RadiusChips.svelte`: The distance as one-tap chips, for sheets with room for them (the Region filter sheet; owner, 2026-11-17), and a "km" box under them for any other di…

#### `ui/src/lib/components/messages/`

- `ChatMarks.svelte`: web's pin and mute marks beside a chat's name (list rows and the chat header).
- `ChatMenu.svelte`: One entry of web's chat menu: a link or an action; `danger` ones sit below a divider.
- `ChatRow.svelte`: One row of web's Messages list: avatar, name, time, last message and unread count, with pin and mute marks. Right-click or a long press (450 ms) open…
- `DeleteChatDialog.svelte`: "Delete this chat?" (ADR 0197, `docs/mockups/delete-from-phone.html`):
- `GroupAddPeople.svelte`: Add people, on a group's page for its managers:
- `GroupFace.svelte`: A group's photo on its page; managers get a camera button and Change photo (ADR 0122).
- `GroupInfoSheet.svelte`: A group's page, as the Rail and Group Chat mockup §3 draws it (owner 2026-11-25):
- `GroupMemberRow.svelte`: One member on a group's page: face, name, Manager pill, and for a manager a ⋮ with a floating menu (Make manager or Stop managing, View profile, Remo…
- `LeaveGroupDialog.svelte`: "Leave this group?", from a chat's menu and from the group's page.
- `PinBar.svelte`: web's Telegram-style pin bar: shows the newest pin; each tap jumps to it and moves on to the next older one. People who may pin can unpin from here.
- `SaveCopySheet.svelte`: Messages nobody online has right now.
- `SuggestionList.svelte`: web's SuggestionList with avatars: people matching what was typed.

#### `ui/src/lib/components/moderation/`

- `CardReport.svelte`: web's ReportControl on a feed card: the index's state, the card's author and link.
- `CoveredNote.svelte`: What stands in for an item enough people reported for child abuse, before a moderator decides (ADR 0184).
- `CoveredPage.svelte`: All that a removed or covered item's own page shows:
- `RemovedNote.svelte`: What stands in for something that was removed.
- `ReportComposer.svelte`: Reporting (Chats, Search and Reports mockups §4):
- `ReportControl.svelte`: web's ReportControl (ADR 0071): the ⋮ menu on a card or a detail header, and the report composer. Cards pass the index's state; the open report itsel…
- `ReportMenu.svelte`: web's ReportMenu: the ⋮ trigger (with "Under review" / "Hidden" beside it while a report is open) and its dialog: Copy link and Report, or the open r…
- `RestrictionNotice.svelte`: web's ModerationRestrictionNotice: on a hidden item's own page the title (and a thread's or post's body) blurs behind the serious-harm notice until t…

#### `ui/src/lib/components/network/`

- `HelpCard.svelte`: One way to help (drawing "Helping the network"):
- `NetworkOverview.svelte`: The Network page's Network tab (ADR 0132; owner's mockup, 2026-12-02):
- `ReachResult.svelte`: What somebody outside found when they tried to reach this computer (ADR 0168), before it becomes a meeting point or passes calls on.

#### `ui/src/lib/components/overlay/`

- `ConfirmDialog.svelte`: web's ConfirmHost (askConfirm): a small alert dialog with Keep and a confirm button.
- `EditSheet.svelte`: web's ProposeEditSheet in the create flow's look (Edit, Plan and Meetup mockups §A, owner 2026-11-24):
- `ImageCropper.svelte`: Move and zoom a cover or picture before it is used (Edit, Plan and Meetup mockups §A, owner 2026-11-24:
- `LeaveDialog.svelte`: "Leave without finishing?" (ADR 0192): Discard on the left, Keep writing filled on the right. Tapping beside it, Escape and Enter all keep what was t…
- `OverlaySheet.svelte`: web's OverlaySheet, the base of every popup:
- `PeopleSheet.svelte`: A row's button (web's actionLabel/actionKind/actionTone/actionDisabled).
- `PhotoViewer.svelte`: web's components/shared/PhotoViewer: a full-screen photo, wheel or pinch to zoom, drag to pan, Escape or × to close. With several photos (a post's, P…
- `ScopeSheet.svelte`: web's ScopeSheet: every tag of a card (its "+N"), searchable, each opening its page.
- `ShareActions.svelte`: The share sheet's three ways out (Owner Notes Mockups §6):
- `ShareSheet.svelte`: One share sheet everywhere (Owner Notes Mockups §6, approved 2026-11-24):
- `ShareUserMenu.svelte`: web's ShareUserMenu: a Share button opening the one share sheet (`ShareSheet`, Owner Notes Mockups §6): faces to send to, a search, and Copy link / S…
- `StepButtons.svelte`: One way to go back or go on (ADR 0192, drawings docs/mockups/step-buttons.html):
- `UpdateSheet.svelte`: web's AddUpdateSheet in the one vote sheet's style (owner, 2026-11-18):

#### `ui/src/lib/components/people/`

- `PausedBadge.svelte`: web's PausedBadge: a small "Paused" tag after a name that a bot review found to be a bot.
- `PlaceStanding.svelte`: A picker row's second line: where they live and their standing (Detail Pages Cleanup §5). `load` reads the person (services' `cachedPerson`).
- `ProfileHero.svelte`: The header of web's ProfilePage (classes styled by styles/profile.css).

#### `ui/src/lib/components/photos/`

- `PhotoField.svelte`: The create and edit forms' photos (ADR 0101, 0151):
- `PhotoIcon.svelte`: A photo frame: the Add photos buttons (posts, threads, requests, comments).

#### `ui/src/lib/components/plans/`

- `PlanCard.svelte`: web's CollapsiblePlanCard: a compact card (title, chips, stages, approval) that opens the plan sheet with its details and the Assess panel. Plans can…
- `PlanDetails.svelte`: An opened plan read top to bottom like a page (Plan, Phase and Feedback Screens, 3):
- `PlanPlace.svelte`: Where a plan happens, as rows (owner, 2026-11-24:
- `PlanQuestion.svelte`: One question of a plan review (Plan review mockup §2, owner 2026-11-25):
- `PlanReview.svelte`: The plan wizard's last step as one card (Edit, Plan and Meetup mockups §B, owner 2026-11-24):
- `PlanReviewSummary.svelte`: Your answers on one page before the vote (Plan review mockup §3):
- `PlanSheet.svelte`: An opened plan as the one vote sheet (owner, 2026-11-18; Plan review mockup, 2026-11-25):
- `PlanStagesEditor.svelte`: The plan wizard's stages step as cards (Edit, Plan and Meetup mockups §B, owner 2026-11-24):
- `PlanWizard.svelte`: web's PlanCreationWizard for project plans (overview, subtype, repository or location, support response, stages, review) and event plans (overview, s…
- `PlanWizardShell.svelte`: web's PlanWizardShell: a step-by-step dialog, full screen on phones, in the create flows' look (Owner Notes Mockups §4): the ×, step bars, and Back a…
- `PlanWizardStep.svelte`: The fields of one plan wizard step (web's PlanCreationWizard body) in the create flow's look (Edit, Plan and Meetup mockups §B):
- `ShareRuleStep.svelte`: A distribution plan's methods (ADR 0141, owner 9 Dec):

#### `ui/src/lib/components/rail/`

- `RailCleared.svelte`: web's Cleared section: dismissed cards, with Restore and Restore all.
- `RailHistory.svelte`: web's History section: what ended, what you signed up for and the votes you cast.
- `RailRow.svelte`: One card in Your activity (Rail and Group Chat mockup §1, owner 2026-11-25):
- `SurfaceTypeLabel.svelte`: web's SurfaceTypeLabel for a project, an event or a help request.

#### `ui/src/lib/components/requests/`

- `ServiceRequestCard.svelte`: web's CollapsibleServiceRequestCard: title, time, status badge, then the details.

#### `ui/src/lib/components/settings/`

- `DistanceChoice.svelte`: Owner's fix 3d (2026-11-17): preset distances you tap, and a box below them you can type any distance into (km). `value` is a radius as the Region fe…
- `PlaceSearchField.svelte`: Owner's fix 3d (2026-11-17): the place sheet keeps its field and list still while results update; it searches on Enter or the button (ADR 0185). "Use…
- `RulesLinks.svelte`: The three texts everyone can read, at the end of Settings and of About.
- `SettingChoice.svelte`: A setting with a few choices: a row showing the current one, and a small sheet listing them (a coloured dot beside each when it has a `swatch`). Choo…
- `SettingPanel.svelte`: A setting that needs more than a list of choices:
- `SettingRow.svelte`: One setting as a row (Settings as drawn, 2026-11-13):
- `SettingSwitch.svelte`: A setting that is on or off, as a row: its name at the left, a switch at the right (Remaining Screens, Settings). `note` is one quiet line under the…

#### `ui/src/lib/components/shell/`

- `CreateFab.svelte`: A short tag after the label ("NEW"); the item is tinted.
- `GuestLook.svelte`: Signed out on a computer there is no Settings, so light, dark and the language are behind one round button beside "Sign in / Sign up" (owner's drawin…
- `LeftRail.svelte`: Invites waiting for an answer (web's unreadCounts.invites).
- `MobileBottomNav.svelte`: Signed out: Sign up in the middle of the bar, a plain icon cell like the rest (ADR 0126).
- `MobileMoreSheet.svelte`: The phone "More" tab's menu (ADR 0098): a floating panel above the nav capsule with web's MobileMoreSheet links (profile or sign in, Settings, About)…
- `RailLinkRow.svelte`: (no description)
- `SignInToCreate.svelte`: Signed out, the create + explains instead of jumping to sign-up (owner, 2026-11-23):
- `SvgGlyph.svelte`: eslint-disable-next-line svelte/no-at-html-tags -- static, trusted markup from panelIcons.ts
- `ThemeChoice.svelte`: System, Light or Dark as one joined control (the owner prefers it joined, 29 Dec 2026):
- `Topbar.svelte`: Top bar ported from web/src/lib/app/shell/AppShell.svelte; styles live in shell.css.

#### `ui/src/lib/components/values/`

- `AddValueSheet.svelte`: web's AddValueSheet, with your own rating in the same step so a new value never sits unrated by its author (Plan, Phase and Feedback Screens, 2).
- `DiscreteScale.svelte`: A 1–10 rating as ten round targets you can hit with a thumb, filled up to your choice (Plan, Phase and Feedback Screens, 2).
- `ValueCard.svelte`: A value as a soft card (Plan, Phase and Feedback Screens, 2):

#### `ui/src/lib/features/about/`

- `AboutPage.svelte`: The About page in web's tabbed reader, the open tab in `?section=` (owner's own copy, 2026-11-10:
- `GetTheApp.svelte`: "Get the app" on the About page (ADR 0115):

#### `ui/src/lib/features/account/`

- `AccountGate.svelte`: `guests`: signed-out people see the page too (web's public pages; reads go through the gateway, holo/guest.ts).
- `DeleteAccountPage.svelte`: The public "how to delete your account" page both app stores ask for (ADR 0147).
- `DeletingHost.svelte`: Shows an account being deleted over the app, and carries on with one that was interrupted.
- `LockScreenOffer.svelte`: The Android app, once: Android doesn't let it ring over a locked screen yet (ADR 0181). The way there is deep in the phone's settings (owner, 29 Dec…
- `NotifyOffer.svelte`: Push notifications offered once per device (Owner Notes Mockups §8), in the passkey offer's style and after it:
- `OnboardingPage.svelte`: web's /onboarding: sign up or log in; once signed in, back to the page that sent you (`?next=`, a path on this site only, or the place kept for them)…
- `PasskeyOffer.svelte`: The passkey offer after signing up or signing in (mockup option C, owner 2026-11-19):
- `PhraseSignIn.svelte`: A device that hasn't accepted this wording of the agreement asks once (ADR 0133).
- `ProgressSteps.svelte`: Sign-up's step dots.
- `SignupFlow.svelte`: The 24 words on the clipboard, in order, for pasting into a document or password manager.
- `Welcome.svelte`: web's onboarding page: Sign up / Log in chips over one panel.

#### `ui/src/lib/features/assets/`

- `AssetsPage.svelte`: More › Assets (ADR 0136, approved mockups "Main", "MainPhone" and "Bodies", 3 Dec):
- `HoldingApplyForm.svelte`: The holding body application (approved mockup):
- `HoldingBodiesTab.svelte`: The Holding bodies tab of More › Assets (approved mockup "Bodies", 3 Dec):
- `HoldingBodyPage.svelte`: A holding body's page (approved mockup "Body", 3 Dec; ADR 0136).
- `HoldingGuidePage.svelte`: Set up a holding body (approved mockup "Guide", 3 Dec):
- `HoldingInsurance.svelte`: The body's insurance line in its Details (approved mockup "Body"; LAUNCH A4):
- `HoldingKey.svelte`: A purchaser's read-only Stripe key (ADR 0140 item 3), on the desktop only.
- `HoldingMoney.svelte`: A holding body's managers and money (approved mockup "Body", 3 Dec):
- `HoldingPay.svelte`: How to pay a holding body (ADR 0139, owner 8 Dec):
- `HoldingPurchasers.svelte`: A holding body's purchasers (approved mockup):
- `ManagersTab.svelte`: The Groups tab of More › Assets: each project that keeps assets for the network, the holding body behind it, and how many assets and funds it has. A…
- `MineGiving.svelte`: Mine's second column: the holding bodies you buy for and your named donations.
- `MineTab.svelte`: Commons › Mine: only on your own screen (8 Dec; redrawn like the other tabs, owner 23 Dec). What you're using, overdue first, what waits for a vote,…
- `NetworkAssetsTab.svelte`: The Assets tab of More › Assets (approved mockups "Main" and "MainPhone", 3 Dec):
- `NetworkFundsTab.svelte`: The Funds tab of More › Assets: every fund under way across the network, soonest deadline first, each with Donate (ADR 0139: the holding body's own p…
- `OpenManager.svelte`: Opening a body's commons management project asks where its things are kept (owner, 2026-12-19):

#### `ui/src/lib/features/borrow/`

- `BorrowDates.svelte`: Whether it comes back, and when.
- `BorrowFind.svelte`: Find what to borrow when no item was tapped (approved mockup "Request", 3 Dec):
- `BorrowHost.svelte`: The one borrowing form, over whatever page it is asked for on (`sp:borrow`):
- `BorrowSheet.svelte`: The one form for borrowing (owner, 23 and 26 Dec 2026):
- `BorrowWho.svelte`: Who an item is borrowed for: you, or a project or event you're in.

#### `ui/src/lib/features/calendar/`

- `CalendarPage.svelte`: My calendar (ADR 0155, approved mockups "Calendar" and "Month"):

#### `ui/src/lib/features/calls/`

- `CallHost.svelte`: web/src/lib/calls/CallHost.svelte: the full-screen call (ring, ringback, timer) and its "Tap to return" pill. Mounted once by the root layout; takes…
- `MicPrimer.svelte`: The microphone sheet before the first call (Owner Notes Mockups §8).

#### `ui/src/lib/features/feedback/`

- `FeedbackItemPage.svelte`: A feedback item on its own page, built like a post (Plan, Phase and Feedback Screens §7):
- `FeedbackPage.svelte`: web's FeedbackPage: bugs and suggestions with votes, compose and detail. The filter and the order are in view (Plan, Phase and Feedback Screens, 7),…

#### `ui/src/lib/features/invites/`

- `InvitesPage.svelte`: web's InvitesPage: invites to private events and communities; nobody joins until they accept (ADR 0061, 0068).

#### `ui/src/lib/features/legal/`

- `AgreementPage.svelte`: (no description)
- `ChildSafetyPage.svelte`: (no description)
- `LegalPage.svelte`: A public page of plain text (privacy policy, child safety rules, agreement).
- `PrivacyPage.svelte`: (no description)

#### `ui/src/lib/features/map/`

- `DirectionsSheet.svelte`: Directions: pick a map app (owner, 2026-11-18). One row per app, the phone's own first, and Copy address; each opens the app on its own and the sheet…
- `LinksCard.svelte`: The links of one place on the map (drawing "Links and commons, tidied", owner 23 Dec 2026):
- `LinksFilters.svelte`: The map filters' Links section (ADR 0154), styled like the sections above it (owner, 19 Dec):
- `LinksLayer.svelte`: The links overlay on the map (ADR 0154): every link while Links is on; a space's web (bright direct links, grey further out; LinksCard says what they…
- `MapControls.svelte`: Full screen, my location and zoom, together at the map's bottom right on a computer (approved drawing "Map controls float on the map", 24 Dec 2026).
- `MapFilterCapsule.svelte`: The map's filters on phones and in fullscreen (Map Redesign §1–2, owner 2026-11-17):
- `MapHost.svelte`: Loads the map panel (and maplibre) only when it first opens, as web does (ADR 0085).
- `MapLoading.svelte`: Map Redesign §4 (owner, 2026-11-17): while pins load, the app's green line runs along the top of the map and faint pin shapes pulse; when they land,…
- `MapPanel.svelte`: web's `features/map/MapPanel.svelte` (ADR 0085):
- `MapPeek.svelte`: A tapped pin's card (Map cards mockup v2, owner 2026-11-25):
- `MapResults.svelte`: web's MapPanel results list beside (or under) the map.
- `MapSpot.svelte`: A tapped stack (Map pin counts option B, owner 2026-12-02):
- `MapTapped.svelte`: What a tap on the map opens: a pin's card, or the list of things at a stacked spot (Map pin counts option B, owner 2026-12-02). It also hands the pin…
- `PlaceSheet.svelte`: Map Redesign §1 (owner, 2026-11-17): the capsule's "Place · distance" opens one sheet for both. The map stays in view behind it under a light tint an…

#### `ui/src/lib/features/messages/`

- `ChatAboutPage.svelte`: Telegram's chat page (Chats, Search and Reports mockups §2):
- `ChatHeader.svelte`: An open chat's header as Telegram draws it (owner, 2026-11-16):
- `ChatMenus.svelte`: Where web's chat menu was opened: a row of either list, or an open chat's header.
- `ConversationView.svelte`: web's MessagesPage with a conversation open:
- `DraftChatView.svelte`: A chat with someone you have not written to yet (Telegram's empty chat):
- `MessagesPage.svelte`: web's MessagesPage: the Personal list (direct and group chats, newest first) with the New message button, the Public list (your projects' chats), and…
- `NewGroupName.svelte`: New group's last step, as Telegram's: name the group, see who is in it, create it.
- `NewMessagePage.svelte`: New message as Telegram does it (owner, 2026-11-14):
- `PublicChatList.svelte`: Messages' Public tab: the chats of the spaces you're in, each with its own picture, or its type's tile when it has none.
- `PublicChatView.svelte`: web's MessagesPage with a project chat open from the Public tab:

#### `ui/src/lib/features/network/`

- `AdvancedServers.svelte`: Desktop only, folded away (ADR 0091, 0168):
- `DeviceStorageCard.svelte`: The Network page's This device tab (mockup B, ADR 0132; ADR 0037's Storage setting):
- `HelpTab.svelte`: Network › Help, desktop only (approved drawing, 23 Dec 2026; ADR 0168):
- `LimitSheet.svelte`: How much space helping while charging may take (ADR 0183).
- `MeetingPointSheet.svelte`: Become a meeting point (ADR 0094's bootstrap server, ADR 0168):
- `NetworkPage.svelte`: More › Network (mockup B, owner 2026-12-02; ADR 0132):
- `PassCallsSheet.svelte`: Pass calls on (approved drawing docs/mockups/members-relays.png, ADR 0209), once members said yes:
- `PhoneStorage.svelte`: Network › This device on Android (approved drawing "Help the network while charging", ADR 0183):
- `PushRelays.svelte`: Network › Relays (ADR 0150, 0209): the always-on nodes that wake people whose app is closed, and pass calls on when two phones can't reach each other…
- `StartSwitch.svelte`: Network › This device, desktop only (ADR 0168):
- `UpdateOffer.svelte`: The installed app says when a newer one is out (ADR 0177), as it opens and when you come back to it.
- `WakePhonesSheet.svelte`: Offer this computer to wake people's phones and pass calls on (a relay, ADR 0150 and 0209).

#### `ui/src/lib/features/notifications/`

- `NotificationsPage.svelte`: web's NotificationsPage: the list, newest first, with "Mark all read".

#### `ui/src/lib/features/people/`

- `BlockSheet.svelte`: "Block rex_q?" (ADR 0133, approved mockup):
- `BotReviewCard.svelte`: web's ProfilePage `.bot-review-card`: an open review with its tally and votes, or a paused account's verdict and re-review (ADR 0074). The tally is t…
- `EditProfileSheet.svelte`: Edit profile, opened over your profile (Profiles and Comments mockups §2):
- `FollowButton.svelte`: web's profile "Follow" action: Follow → Requested (pending approval) or Following.
- `FollowRequests.svelte`: web's "Follow requests" card on your own profile (Decline / Accept).
- `MessageButton.svelte`: A profile's "Message" action: straight to the chat with this person, as Telegram does (empty until the first message is sent; your existing chat if y…
- `OwnProfile.svelte`: Your own profile: ProfileView for the signed-in agent.
- `PeoplePage.svelte`: Home until projects land (M2c): everyone with a profile.
- `ProfileBlockSheet.svelte`: The profile's Block sheet, driven by its `ProfileBlock` (ADR 0133), and its Report sheet.
- `ProfileMenu.svelte`: The ⋮ on a profile (owner, 2026-11-24), opening the chat header's floating menu:
- `ProfileView.svelte`: web's profile page (hero, Message, Vouch); `children` is the person's feed under it.
- `ReportPersonSheet.svelte`: Reporting a person from their profile (docs/mockups/store-ready.html).
- `TrustSheets.svelte`: web's Trust sheet (Vouchers / Bot marks tabs) and the "Mark … as a possible bot?" confirm.

#### `ui/src/lib/features/projects/assets/`

- `AskedItem.svelte`: What one request asks for, read from the project that keeps it (the borrowing side has no list of its own), with this page's vote on it.
- `AskedSheet.svelte`: Something asked for, from "Needs attention" (owner, 29 Dec 2026:
- `AssetsNote.svelte`: The Commons tab's last lines: how things get here, and the way to the network's commons.
- `AssetsTab.svelte`: A project's Assets tab (ADR 0136, approved drawing "Links and commons, tidied", owner 23 Dec 2026):
- `CommonsItem.svelte`: An item opened in the Commons tab of the project that keeps it:
- `DonateHost.svelte`: A feed card's Donate (`sp:donate` from FundLine):
- `FundDonate.svelte`: The Assets tab's Donate sheet: the fund's holding body, you, and sharing as a post.
- `HandOverSheet.svelte`: A request's hand-over (approved mockup "Handover", 3 Dec; ADR 0136, 0138):
- `RecordGiftSheet.svelte`: Record a gift (approved mockup "Group", 3 Dec; ADR 0136):
- `RecordPaymentSheet.svelte`: A purchaser records a payment their holding body's account shows, or a refund it paid (ADR 0139:
- `StartFundSheet.svelte`: Start a fund (approved mockup "Fund", 3 Dec; ADR 0136):

#### `ui/src/lib/features/projects/create/`

- `CreateEvent.svelte`: web's CreateEventPage: basics → audience → who → control → location → plan (organizer-controlled) → overview. A public event starts as a proposal, no…
- `CreateProject.svelte`: web's CreateProjectPage without its Type step (ADR 0059), in the Creating Through Plans mockup's order:

#### `ui/src/lib/features/projects/detail/`

- `ContextPanel.svelte`: A project's or event's Details tab (Plan, Phase and Feedback Screens, 1):
- `DetailFund.svelte`: A project's or event's fund on its Details tab (owner, 19 Dec):
- `DetailShare.svelte`: web's "Share +" on ProjectOverviewHeader / EventOverviewHeader.
- `DockMore.svelte`: The joined dock's ⋯ (Detail Pages Cleanup §4):
- `GuestShare.svelte`: Share for someone browsing signed out: the device's share sheet, or the link copied.
- `JoinActions.svelte`: The dock before you join (Detail Pages Cleanup §4):
- `LinksOnMap.svelte`: The Links tab's "See these links on the map" (ADR 0154):
- `LinksTab.svelte`: web's DetailLinksTab, as drawn in "Links and commons, tidied" (owner, 23 Dec 2026):
- `ParticipationDock.svelte`: web's Take part dock (ProjectDetailPage's participation DetailActionDock):
- `ParticipationPanel.svelte`: web's ProjectLifecyclePanel: the phase stepper, the selected phase's context (kicker, title, summary), then its work (values in Proposal, plans, M3b;…
- `PostedWhere.svelte`: A new proposal's "Where is it posted?" (ADR 0126):
- `PrivateRow.svelte`: A private-community proposal's "Private to …" row (ADR 0126), and, for any space, its creator's app keeping the directory listing in step:
- `ProjectChat.svelte`: web's ProjectChatTab: the project's "# project-chat", polled while the tab is open.
- `ProjectDetail.svelte`: web's ProjectDetailPage: Details, Participation, Chat, Links and History tabs. Events are project clones (ADR 0057), so web's EventDetailPage is this…
- `ProjectDock.svelte`: web's Details dock: signals, Vote on edits and updates, Join, Share, and Update for members. ADR 0099: Support and Oppose are a capsule above the act…
- `ProjectHistory.svelte`: The History tab of a project or event: its decisions, a software project's votes (ADR 0086) and, as on web, its link create and sever votes (read whe…
- `ProposeEditSheet.svelte`: Propose edit with the space's cover and picture on top (Owner Notes Mockups §2, ADR 0117):
- `SpaceArtHeader.svelte`: A project's, service's or event's cover at the top of its page (ADR 0117), edge to edge like a profile (Details Header Mockups, B).
- `TabPanel.svelte`: A detail tab's panel that stays mounted while hidden (its state survives switching).
- `WhereShared.svelte`: Propose edit's "Where it's shared" (ADR 0126):

#### `ui/src/lib/features/projects/discussions/`

- `CreatePost.svelte`: web's CreatePostPage: one public note for your personal feed (ADR 0070), with up to ten photos (ADR 0101), each resized to fit 1 MB as chat photos ar…
- `CreateThread.svelte`: web's CreateThreadPage: Basics (title, opening post) → Tags (ADR 0070).
- `DiscussionActions.svelte`: A post or thread page's actions (ADR 0100):
- `DiscussionPage.svelte`: web's ThreadDetailPage and PostDetailPage (ADR 0070):
- `DiscussionTools.svelte`: The tools of web's thread and post pages:
- `EditSpace.svelte`: Edit your post or thread (ADR 0151): its words (and a thread's title) and its photos, which you can remove or add to. The page then shows a quiet "Ed…
- `PostCommentView.svelte`: A post's comment opened as its own view (owner's screenshots, 2026-11-24, as on Twitter):
- `PostHeader.svelte`: web's PostDetailPage header, laid out as the feed's post row opened up (ADR 0100):
- `ThreadOverview.svelte`: web's ThreadOverviewPanel (ADR 0100). Detail Pages Cleanup §3: the shared header (the thread icon, the channel and "Thread · 12m"), the title, "Creat…

#### `ui/src/lib/features/projects/distribution/`

- `BatchInfoSheet.svelte`: A batch that isn't on a list (mockup screens 5 and 10):
- `BatchPic.svelte`: A batch's photo as a small tile; a crate drawn in the brand colour when there's none, or while it loads.
- `BatchSheet.svelte`: "Produced for distribution" (mockup screens 4 and 9), from the + menu:
- `BatchTerms.svelte`: What's produced is an asset (ADR 0144, owner 9 Dec):
- `FollowPick.svelte`: "What was made" in the batch form (owner, 9 Dec):
- `ItemSheet.svelte`: One batch's sheet, opened from its row under the Activity calendar (ADR 0141, owner 9 Dec):
- `ProducedAddDock.svelte`: The Take part dock's + on the Produced tab (walkthrough, owner 9 Dec):
- `ProducedFact.svelte`: The Details tab's produce row (walkthrough, 9 Dec):
- `ShareQueue.svelte`: A hand-out's queue or draw: who goes first by rotation, who has received one and how much, and disputed ticks. While a hand-out is under way, whoever…
- `ShareYou.svelte`: Where you stand at the hand-out shown, and "I received one" while it's under way (the receiver ticks themselves; owner, 9 Dec).
- `StockCard.svelte`: What the project has produced, under the Activity calendar (ADR 0141, owner 9 Dec; mockup screens 2, 8 and 11):
- `StockRow.svelte`: One batch under the calendar (mockup screen 2):
- `TakeDialog.svelte`: How much someone took at a hand-out, when it matters (owner, 9 Dec):

#### `ui/src/lib/features/projects/feed/`

- `FeedFilterBar.svelte`: A channel's, community's or the Platform's feed bar (Scope Filters mockups §1a):
- `FeedFilterSheet.svelte`: The feed's filter sheet (Polish Pass §2, Scope Filters §1):
- `FeedHeader.svelte`: The top of the public feed (ADR 0102): Home, Global and Region as word tabs, and one button opening a sheet with web's other four menus (audience, fi…
- `FeedLook.svelte`: On a computer, beside a feed's filter button:
- `HomeFeedEmpty.svelte`: What Home, Global and Region say when they have nothing to show (Scope Filters mockups §2), most specific first:
- `NewPosts.svelte`: Over a feed while newer posts wait: they come in when you ask, never while you read.
- `ProfileFeed.svelte`: A person's profile feed (Profiles and Comments mockups §2):
- `ProjectFeed.svelte`: web's PublicFeed (projects only until threads/events land):
- `RegionControls.svelte`: web's PublicFeed Region controls (place search, device location, radius, online list), as the top of the feed's filter sheet (Polish Pass mockups, 20…

#### `ui/src/lib/features/projects/help/`

- `CreateHelpRequest.svelte`: web's CreateHelpRequestPage: basics → location → timing → scope → roles → overview (ADR 0067). Scope is the app's tags until channels and communities…
- `HelpRequestDetail.svelte`: web's HelpRequestDetailPage: Details (the request, its roles and votes) and Chat (ADR 0067). The page is re-created per id, so reading `id` once is i…
- `HelpRolesDock.svelte`: web's HelpRequestRolesSection as drawn (Invites, Help Requests and Software Screens, 2):
- `HelpRolesStep.svelte`: A request's roles (Polish Pass mockups, 2026-11-16):

#### `ui/src/lib/features/projects/members/`

- `MemberRow.svelte`: One row of the member list (Detail Pages Cleanup §6):
- `MembersPage.svelte`: The member list as a full page (Detail Pages Cleanup §6, v5):
- `ProjectMembers.svelte`: The project's member page opened from somewhere other than the project (a project chat in Messages):

#### `ui/src/lib/features/projects/phases/`

- `ActivityPhase.svelte`: web's Activity phase: calendar, composer, agenda, stock and Past activity. An event's marks its plan's days and takes activities only on them, until…
- `ClosedSummary.svelte`: A closed project's Take part (Plan, Phase and Feedback Screens, 4):
- `JoinFirst.svelte`: Everyone sees Join on a role; only members take one, so a non-member is asked to join the project first, and one tap does both (owner, 2026-12-15).
- `PastSessions.svelte`: Past sessions under the upcoming ones (Take part option 2, owner 2026-12-02), with a software project's decisions among them.
- `PhaseChangeSection.svelte`: web's ProjectPhaseChangeSection: the gate note and the Phase ▾ button, which opens every move (advance or close, and each return) on one sheet with t…
- `PlanPhase.svelte`: web's ProjectLifecyclePlanPhaseContent: the plans of one plan phase, members' assessment, and the wizard to add one while that phase is current.
- `ValuePhase.svelte`: web's ProductiveLifecyclePhaseOne (also CollectiveServicePhaseOne):

#### `ui/src/lib/features/projects/qrcard/`

- `QrCardSheet.svelte`: Download a QR card (QR Share Cards mockup, owner 2026-11-24):

#### `ui/src/lib/features/projects/requests/`

- `CollectiveRequests.svelte`: A collective service's requests (web's CollectiveServicePhaseFive, ADR 0089):
- `RequestComposer.svelte`: web's personal-request-form-sheet ("Request service").
- `RequestList.svelte`: A collective service's Requests tab (approved mockup, 2026-12-09):
- `RequestSettingsSheet.svelte`: web's personal-request-settings-sheet: the creator's settings apply at once. With `vote`, web's collective-request-settings-sheet: a change members v…
- `ServiceSettings.svelte`: A collective service's Request settings, a change the members vote on (ADR 0089).

#### `ui/src/lib/features/projects/scopes/`

- `CommunityInvitePanel.svelte`: web's CommunityInvitePanel for a private community:
- `CreateScope.svelte`: web's CreateChannelPage and CreateCommunityPage:
- `PlatformSource.svelte`: #platform's Source code line under its description (owner, 1 Dec, mockup option B):
- `ScopeDecisionCard.svelte`: One scope decision as a card (Channel Pictures mockups §3):
- `ScopeHeader.svelte`: A channel's, community's or the Platform's header (Remaining Screens, 3; Channel Pictures mockups §1), the same shape as a profile:
- `ScopePage.svelte`: web's DirectoryFeedLayout + ScopeDirectoryHeader for a channel or community (ADR 0068):
- `ScopeSettingsSheet.svelte`: A scope's Settings (the pencil), redrawn like Edit profile (Channel Pictures mockups §2):
- `ScopeSheetArt.svelte`: The top of a scope's Settings (Channel Pictures mockups §2):
- `ScopeTagsStep.svelte`: The create flows' channel and community step (ADR 0068; Polish Pass mockups, 2026-11-16):
- `ScopeVoteSheet.svelte`: web's ScopeVoteSheet, redrawn (Channel Pictures mockups §3):
- `ScopeWhoDecides.svelte`: web's "Who decides" section of a private community's settings (ADR 0068):

#### `ui/src/lib/features/projects/software/`

- `CodeAddDock.svelte`: The Take part dock's + on the Code tab (owner, 2026-12-02):
- `PullRequestSheet.svelte`: A pull request's three steps as the one vote sheet (owner, 2026-11-18):
- `SoftwarePanel.svelte`: web's ProjectSoftwareGovernancePanel (ADR 0086) as drawn (Invites, Help Requests and Software Screens, 3):
- `SoftwareWizard.svelte`: web's SoftwareGovernanceWizard (ADR 0086):

#### `ui/src/lib/features/search/`

- `SearchOverlay.svelte`: The full-screen search (Chats, Search and Reports mockups §3, like Reddit's and Substack's):
- `SearchPage.svelte`: web's SearchPage: the query and kind come from the URL (`?q=`, `?type=`).

#### `ui/src/lib/features/settings/`

- `AccountSettings.svelte`: (no description)
- `AppearanceSettings.svelte`: web's Appearance section: language, type size, theme, accent colour and font, kept on this device, and the Display timezone (ADR 0114 for the languag…
- `BlockedSettings.svelte`: Settings › Blocked people (ADR 0133, approved mockup):
- `DeviceSettings.svelte`: Settings > Devices: this device, paired devices, pairing.
- `FollowSettings.svelte`: web's "Follow requests" and "Privacy" settings.
- `NotificationSettings.svelte`: web's Notifications settings for the kinds the app has; on this device.
- `ProfileSettings.svelte`: As drawn: who you are on top, then one row per field; a row opens a small sheet.
- `PushSettings.svelte`: Push notifications on this device (ADR 0108), under the categories they follow.
- `RegionalSettings.svelte`: web's Regional settings: the default location (Region feed and map), and the device-location opt-in. Kept on this device (ADR 0081).
- `RemoveDevice.svelte`: Taking a lost or sold device away (approved screen, 23 Dec 2026; ADR 0175).
- `SettingsPage.svelte`: web's settings layout: a section nav beside cards (Profile, Appearance, Regional, Notifications, Devices, Follow requests, Privacy, Account).
- `TimezoneSetting.svelte`: web's Display timezone: activity, event and request times show (and are typed) in it. A row in Appearance; the sheet filters every zone the browser k…

#### `ui/src/lib/features/settings/link/`

- `LinkApprove.svelte`: Add a device, on a signed-in one (approved mockup, 2026-12-09):
- `LinkCodeCard.svelte`: A linking code (approved mockup, 2026-12-09):
- `LinkConfirm.svelte`: Confirming a scanned or typed code on the signed-in device (approved mockups, 2026-12-09 and 23 Dec 2026; ADR 0175).
- `LinkDevicePage.svelte`: `/link-device` (ADR 0145, approved mockup 2026-12-09).
- `LinkWaiting.svelte`: A signed-out browser or app asks to be added (approved mockup, 2026-12-09, flow A):

#### `ui/src/lib/features/settings/qr/`

- `MyCode.svelte`: My code tab: your sticker, Save image and Share (Profile QR mockup board 2).
- `QrPanel.svelte`: My QR code and Scan in one full-screen panel with two tabs (Profile QR mockup, owner 2026-12-01).
- `QrScan.svelte`: Scan tab (Profile QR mockup board 3): the back camera inside a frame, a torch and From photo. A profile's code shows who it is; any other page's code…
- `Scanned.svelte`: A scanned profile (Profile QR mockup board 4):

#### `ui/src/lib/features/shell/`

- `AppShell.svelte`: The app frame: top bar, left and right rails, the map overlay, the bottom nav and More sheet on phones, and the + menu. Background loops live in shel…
- `AuthActionNotice.svelte`: web's AuthActionNotice, now only for why an account was signed out; and "Sign in to take part" for a guest who tries something that needs an account,…
- `HeldVoteHost.svelte`: Votes that can still be undone (ADR 0190):
- `PhotoCropHost.svelte`: The one crop screen for a person's photo and cover; pages ask for it with `cropPhoto` (stores/photoCrop).
- `PullToReload.svelte`: Pull down at the top of a page to load it again (owner's drawing 7, 29 Dec 2026; ADR 0206):
- `RailWeek.svelte`: The rail's "This week" card (ADR 0155): the week's days with dots, and your next two things; a day or the calendar button opens My calendar there.
- `RightRailPanel.svelte`: Your activity (Screen Review §1, owner 2026-11-18):
- `ScopeDiscoverSheet.svelte`: web's ScopeDiscoverSheet (left rail "Discover"), as drawn (Plan, Phase and Feedback Screens, 6):
- `ShareHost.svelte`: The share sheet cards and comments open (Owner Notes Mockups §6).
- `ShellPage.svelte`: The page in the shell: out of sight until all of it is here (ADR 0205).

#### `ui/src/lib/features/urgent/`

- `UrgentPage.svelte`: A moderator's urgent screen (Moderator powers drawings §2, ADR 0184):

### Stylesheets

#### `ui/src/lib/components/styles/`

- `about.css`: Ported from web/src/lib/features/about/AboutPage.svelte (ADR 0032, scripts/port-styles.py)
- `activities.css`: Ported from web/src/lib/components/cards/project-detail/ActivityAgendaList.svelte (ADR 0032, scripts/port-styles.py)
- `additions.css`: App-specific CSS (not from web/; ADR 0032).
- `calls.css`: Ported from web/src/lib/calls/CallHost.svelte (ADR 0032, scripts/port-styles.py)
- `cards.css`: Ported from web/src/lib/components/cards/shared/FeedSurface.svelte (ADR 0032, scripts/port-styles.py)
- `chat.css`: Ported from web/src/lib/components/chat/LiveChatPanel.svelte (ADR 0032, scripts/port-styles.py)
- `collective-service.css`: Ported from web/src/lib/features/projects/detail/lifecycle/collective-service/phases/CollectiveServicePhaseFive.svelte (ADR 0032, scripts/port-styles…
- `confirm.css`: Ported from web/src/lib/components/shared/ConfirmHost.svelte (ADR 0032, scripts/port-styles.py)
- `create.css`: Ported from web/src/lib/features/create/shared/CreateFlowLayout.svelte (ADR 0032, scripts/port-styles.py)
- `detail.css`: Ported from web/src/lib/components/shared/MembershipSplitButton.svelte (ADR 0032, scripts/port-styles.py)
- `discussion.css`: Ported from web/src/lib/components/discussion/DiscussionPanel.svelte (ADR 0032, scripts/port-styles.py)
- `fab.css`: Ported from web/src/lib/app/shell/CreateFab.svelte (ADR 0032, scripts/port-styles.py)
- `feed.css`: Ported from web/src/lib/features/public-feed/PublicFeed.svelte (ADR 0032, scripts/port-styles.py)
- `feedback.css`: Ported from web/src/lib/features/feedback/FeedbackPage.svelte (ADR 0032, scripts/port-styles.py)
- `governance.css`: Ported from web/src/lib/components/shared/VoteDecisionBody.svelte (ADR 0032, scripts/port-styles.py)
- `history.css`: Ported from web/src/lib/components/shared/DecisionHistoryList.svelte (ADR 0032, scripts/port-styles.py)
- `icon-menu.css`: Ported from web/src/lib/components/shared/IconMenuButton.svelte (ADR 0032, scripts/port-styles.py)
- `invites.css`: Ported from web/src/lib/features/invites/InvitesPage.svelte (ADR 0032, scripts/port-styles.py)
- `links.css`: Ported from web/src/lib/features/detail-links/DetailLinksTab.svelte (ADR 0032, scripts/port-styles.py)
- `location.css`: Ported from web/src/lib/components/shared/LocationPicker.svelte (ADR 0032, scripts/port-styles.py)
- `map.css`: Ported from web/src/lib/features/map/MapPanel.svelte (ADR 0032, scripts/port-styles.py)
- `messages.css`: Ported from web/src/lib/components/shared/PageHeader.svelte (ADR 0032, scripts/port-styles.py)
- `notice.css`: Ported from web/src/lib/components/shared/AuthActionNotice.svelte (ADR 0032, scripts/port-styles.py)
- `notifications.css`: Ported from web/src/lib/features/notifications/NotificationsPage.svelte (ADR 0032, scripts/port-styles.py)
- `onboarding.css`: Ported from web/src/lib/features/onboarding/OnboardingPage.svelte (ADR 0032, scripts/port-styles.py)
- `paused.css`: Ported from web/src/lib/components/shared/PausedBadge.svelte (ADR 0032, scripts/port-styles.py)
- `photo-viewer.css`: Ported from web/src/lib/components/shared/PhotoViewer.svelte (ADR 0032, scripts/port-styles.py)
- `plans.css`: Ported from web/src/lib/features/projects/detail/lifecycle/productive/phases/ProjectLifecyclePlanPhaseContent.svelte (ADR 0032, scripts/port-styles.p…
- `profile.css`: Ported from web/src/lib/features/profile/ProfilePage.svelte (ADR 0032, scripts/port-styles.py)
- `rail.css`: Ported from web/src/lib/features/right-rail/RightRailPanel.svelte (ADR 0032, scripts/port-styles.py)
- `report.css`: Ported from web/src/lib/components/shared/ReportControl.svelte (ADR 0032, scripts/port-styles.py)
- `scopes.css`: Ported from web/src/lib/features/shared-directory/DirectoryFeedLayout.svelte (ADR 0032, scripts/port-styles.py)
- `search.css`: Ported from web/src/lib/features/search/SearchPage.svelte (ADR 0032, scripts/port-styles.py)
- `service-requests.css`: Ported from web/src/lib/features/projects/detail/lifecycle/individual-service/phases/IndividualServicePhaseOne.svelte (ADR 0032, scripts/port-styles.…
- `settings.css`: Ported from web/src/lib/features/settings/SettingsPage.svelte (ADR 0032, scripts/port-styles.py)
- `share.css`: Ported from web/src/lib/components/shared/ShareUserMenu.svelte (ADR 0032, scripts/port-styles.py)
- `sheets.css`: Ported from web/src/lib/components/shared/OverlaySheet.svelte (ADR 0032, scripts/port-styles.py)
- `software.css`: Ported from web/src/lib/features/projects/detail/components/ProjectSoftwareGovernancePanel.svelte (ADR 0032, scripts/port-styles.py)
- `values.css`: Ported from web/src/lib/features/projects/detail/lifecycle/productive/phases/ProductiveLifecyclePhaseOne.svelte (ADR 0032, scripts/port-styles.py)
- `wizard.css`: Ported from web/src/lib/components/shared/PlanWizardShell.svelte (ADR 0032, scripts/port-styles.py)

#### `ui/src/lib/components/styles/ux/`

- `about.css`: About (ADR 0103): a calmer headline, the four sections as one segmented control that stays at the top while you read, and summary cards opening each…
- `activity.css`: The activity phase (ADR 0102): Upcoming / Past tabs, a week strip with the month behind its name, and activities as soft cards grouped by day. Overri…
- `activitysheet.css`: An opened activity: an icon leads each line, and the actions are pills.
- `activitywizard.css`: Activity creation (mockup v2, owner 2026-11-25):
- `agreement.css`: The community agreement at sign-up (ADR 0133, mockup "Terms A"):
- `answers.css`: One way to say yes or no (ADR 0190, drawings docs/mockups/yes-no.html):
- `assetmine.css`: Commons › Mine: the lists are things.css's; this is only their columns.
- `assets.css`: Assets (ADR 0136, approved mockups 3 Dec):
- `assetsheet.css`: The asset sheets (approved mockup "Request", 3 Dec).
- `assettables.css`: More › Assets tabs and the network's tables (approved mockups "Main" and "MainPhone", 3 Dec).
- `backbuttons.css`: Owner's fix 3f (2026-11-17): Settings › Appearance › "Show back buttons" off (this device) hides every round back button; the system back gesture doe…
- `blocking.css`: Blocking (ADR 0133, approved mockup): the Block sheet, folded content and Blocked people.
- `board.css`: The Moderators sheet and its steps and confirm sheets (mockup approved 2026-11-19):
- `calendar.css`: My calendar and the right rail's week (ADR 0155; mockups "Calendar" and "Month" approved 18 Dec 2026, rebuilt to them 19 Dec:
- `cardsa.css`: Feed cards A (owner's mockup, 2026-11-30; ADR 0125):
- `charging.css`: Network › This device on Android (approved drawing "Help the network while charging").
- `chat.css`: Chat bubbles and the message bar (owner approved 2026-11-13):
- `chatabout.css`: A chat's page (Chats, Search and Reports mockups §2):
- `chatdeleted.css`: Deleting a private chat (docs/mockups/delete-from-phone.html):
- `chathead.css`: An open chat's header as Telegram draws it (owner, 2026-11-16, Chats mockups v2):
- `chatmenus.css`: The chat menu (⋮ on a chat, a row's long press) and a message's menu as one floating card:
- `chattop.css`: The top of a long chat: older messages on their way, or its start (ADR 0171).
- `choicerows.css`: Choice rows (Edit, Plan and Meetup mockups, owner 2026-11-24):
- `commentedits.css`: Photos in comments, and editing or deleting your own (ADR 0151).
- `commentreply.css`: Comments with their author's photo, one composer that a bar points at a comment, the comment being answered outlined, and "Sending…" (Profiles and Co…
- `commentrow.css`: "Commented" rows and the context line over a followed person's card (Profiles and Comments mockups §1, §3; ADR 0107).
- `comments.css`: Comments on posts (ADR 0100): flat, Twitter-style rows. An avatar column, the name and time, the comment; replies sit at the same level under their p…
- `confirmtick.css`: A choice inside a question (Delete a private chat, picture 8):
- `connerror.css`: Can't reach the network (option B, owner 2026-12-02):
- `controls.css`: Bare icon buttons and floating controls (ADR 0098):
- `create.css`: A new proposal (Creating Through Plans mockup, ADR 0059):
- `createevent.css`: A private event's create steps (Polish Pass mockups, 2026-11-16):
- `createflow.css`: Every create flow (Polish Pass mockups, 2026-11-16):
- `createparts.css`: Parts of the create flows (Polish Pass mockups, 2026-11-16):
- `createsteps.css`: Steps of particular create flows (Polish Pass mockups, 2026-11-16):
- `cropper.css`: The crop screen (Edit, Plan and Meetup mockups §A, owner 2026-11-24):
- `daytime.css`: A small month calendar and time wheels (Activity creation mockup v2, owner 2026-11-25).
- `decisionsheet.css`: The one vote sheet (owner, 2026-11-18: "we need some consistency", mockup approved): a green kind line over a plain headline, the proposal unboxed, o…
- `deleteaccount.css`: The public account-deletion page (ADR 0147).
- `deleting.css`: (no description)
- `desktop.css`: On a computer an action button is as wide as its words (approved drawings "The app on a big screen", 24 Dec 2026).
- `desktopsheets.css`: Popups on a computer (approved drawing "Popups made for a mouse", 24 Dec 2026):
- `detail.css`: Detail pages (ADR 0099): overrides of the ported detail.css. Tabs are plain words with an underline on phones (as on Twitter's profile page) and a ro…
- `detailchat.css`: Owner's fix 3a (2026-11-17): the Chat tab of projects, events and requests looks like Messenger. The page's tabs name the chat, so there's no "# proj…
- `detailfacts.css`: Detail Pages Cleanup §3–4: a detail page's facts as one grouped card of rows.
- `details.css`: A project's or event's Details tab (Plan, Phase and Feedback Screens, 1).
- `detailtabs.css`: The action dock, with the open Support / Oppose row above it, floats over a project's page.
- `directions.css`: The Directions sheet (owner, 2026-11-18):
- `discover.css`: Discover (Plan, Phase and Feedback Screens, 6), portaled outside the shell:
- `dock.css`: The detail dock (ADR 0099): a round back button and one capsule of actions in the nav capsule's style, with the Support / Oppose capsule above. It ta…
- `dockbar.css`: ADR 0125 (owner's mockup "Project 3", 2026-11-30):
- `dockjoin.css`: The dock's buttons as joined segments (owner, 2026-11-18, mockup approved:
- `dockmore.css`: The joined dock's ⋯ menu (Detail Pages Cleanup §4), in the chat menus' card style.
- `donate.css`: The Donate sheet (approved mockup "Donate", 3 Dec 2026).
- `donatedone.css`: You paid, or your post is up.
- `editsheet.css`: Propose edit in the create flow's look (Edit, Plan and Meetup mockups §A, owner 2026-11-24):
- `empty.css`: Empty feeds and lists, and the end of a feed (Scope Filters mockups §2):
- `feed.css`: Feed rows (ADR 0097): overrides of the ported cards.css, never edits to it. Twitter's phone rows: no type stripe, larger type, a spread row of bare i…
- `feedback.css`: Feedback (Plan, Phase and Feedback Screens, 7):
- `feedhead.css`: The top of the feed (ADR 0102): word tabs for the scope, one button for the other menus, and the filter sheet's segmented choices.
- `feedlook.css`: A computer's choice of how feeds look (ADR 0203):
- `feedpills.css`: Feed rows' actions as the detail pages' soft pills (owner, 2026-11-24), under the row's text; the pills and their spread are item.css's.
- `feedrow.css`: The feed row's header (ADR 0102) and the row's indent under it.
- `filterbar.css`: A channel's, community's or the Platform's feed bar (Scope Filters mockups §1a):
- `fundline.css`: A fund's row (owner, 23 Dec 2026, option B):
- `getapp.css`: "Get the app" on the About page (ADR 0115).
- `groupedit.css`: A group's page (Rail and Group Chat mockup §3, owner 2026-11-25):
- `heldvote.css`: The five seconds a final vote can be undone in (ADR 0190):
- `help.css`: A request's page as drawn (Invites, Help Requests and Software Screens, 2):
- `helping.css`: Network › Help and its popups (approved drawing "Helping the network", 23 Dec 2026).
- `index.css`: The UX pass's styles (docs/plans/UX.md), loaded by AppShell after the ported styles.
- `invites.css`: Invites as drawn (Invites, Help Requests and Software Screens, 1):
- `item.css`: A post or thread page's own item (ADR 0100):
- `itemplain.css`: Detail Pages Cleanup §3–4 and Profiles and Comments §4, as drawn (owner, 17 Nov:
- `leave.css`: Deactivate account: what goes and what stays (ADR 0133, mockup "Leaving").
- `linkcomposer.css`: Link a project in the create flows' look (Owner Notes Mockups §5):
- `linkdevice.css`: Linking a device by QR or three words (ADR 0145, approved mockup 2026-12-09).
- `links.css`: A project's Links and History tabs (Polish Pass mockups, 2026-11-16):
- `loading.css`: What shows while something loads (ADR 0205), and the opening screen (owner's fix 3c).
- `mapbar.css`: The map on a computer, not full screen (approved drawing "Map controls float on the map", 24 Dec 2026):
- `mapcapsule.css`: Map Redesign §1 (owner, 2026-11-17): the capsule spans the bottom of the map with "Place · distance", Filters and the list; "My location" floats just…
- `mapcards.css`: The map's results drawn as Global feed rows (owner, 2026-11-16):
- `mapfilters.css`: The map's filters on phones and in fullscreen (ADR 0103; Polish Pass, 2026-11-16):
- `mapfull.css`: Fullscreen is the whole screen (owner, 2026-11-17):
- `maplinks.css`: The map's links overlay and its filters (ADR 0154; mockup approved 18 Dec 2026).
- `mappeek.css`: A tapped pin's sessions and approximate requests (Map cards mockup v2, owner 2026-11-25).
- `mappins.css`: Map Redesign (owner, 2026-11-17): round pins by kind with the feed's symbols, counts for pins too close to tell apart, and a tapped pin's card. Pins…
- `mapspot.css`: A tapped stack's list (Map pin counts option B, owner 2026-12-02):
- `meetup.css`: A meetup's "How do you meet?" (Edit, Plan and Meetup mockups §C, ADR 0119):
- `members.css`: The member list page (Detail Pages Cleanup §6).
- `menus.css`: The create menu and the phone's More menu (ADR 0098):
- `messages.css`: Messages (owner approved 2026-11-13): a soft Personal / Public switch, larger rows with unread in bold and a count, and a conversation header of roun…
- `network.css`: The Network page (mockup B, owner 2026-12-02; ADR 0132):
- `newgroupsteps.css`: A new group's steps, where the thumb is; the list scrolls under them.
- `newmessage.css`: New message and New group, as Telegram's (owner, 2026-11-14):
- `newposts.css`: The "New posts" button (ADR 0176): floats over the feed under the top bar and takes no room, so nothing moves when it comes.
- `nextsession.css`: A card's next planned activity as a date tile (feed card facts option C, owner 2026-12-02):
- `notifications.css`: Notifications (owner approved 2026-11-13):
- `onboarding.css`: Sign-up and log-in (owner approved 2026-11-13):
- `passkeysheet.css`: The passkey offer sheet (mockup option C):
- `payoptions.css`: A holding body's ways to be paid (owner, 8 Dec):
- `people.css`: The People list (Remaining Screens, 6): plain rows with a larger face, no card.
- `photo-strip.css`: The full-screen viewer's slide between photos and a post's thumbnail strip (mockup option A, owner 2026-12-03).
- `photos.css`: A post's photos (ADR 0101): a rounded grid under the text, as on Twitter. One photo keeps its shape up to a tall limit; two sit side by side; three p…
- `pills.css`: Choices as soft pills that wrap whole words (Polish Pass mockups, 2026-11-16).
- `pinonmap.css`: "Place it on the map" (owner, 2026-12-15):
- `placesearch.css`: The search button at the end of a place field (ADR 0185):
- `planreview.css`: Plan review (Plan review mockup, owner 2026-11-25):
- `plansheet.css`: An opened plan (Plan, Phase and Feedback Screens, 3), portaled outside the shell:
- `planstages.css`: The plan wizard's stage cards, review card and option rows (Edit, Plan and Meetup mockups §B, owner 2026-11-24).
- `privatepost.css`: Private-community proposals (ADR 0126): where a new proposal is posted, the warning that a private one can't use what the network owns, and the page'…
- `profile.css`: Profile (owner approved 2026-11-13): a larger photo over a soft band, the name with its standing chip, and action buttons with words. Overrides of th…
- `profileedit.css`: Edit profile, over the profile (Profiles and Comments mockups §2).
- `qrcard.css`: QR share cards (QR Share Cards mockup, owner 2026-11-24):
- `qrscan.css`: Profile QR code and scanner (Profile QR mockup, owner 2026-12-01):
- `quotecard.css`: A quote post's quoted card (Owner Notes Mockups §6), drawn like the card under a comment on a profile (commentrow.css), wherever it shows:
- `radius.css`: The distance button (owner, 2026-11-17): the whole box is one button with a real chevron; it opens the Distance sheet (chips, as the Region filter ha…
- `rail.css`: Right rail cards (ADR 0098): overrides of the ported rail.css. No type stripe; the type is the top line's icon + label. Only History rows carry a str…
- `railcards.css`: Your activity's cards (Rail and Group Chat mockup §1, owner 2026-11-25):
- `rails.css`: Owner's fix 3g (2026-11-17): on phones the side panels and their scrim stopped at the old edge-to-edge bottom nav's band, so since the nav and the de…
- `railtabs.css`: Your activity (Screen Review §1, owner 2026-11-18):
- `region.css`: Region's place line under the feed tabs (Polish Pass mockups).
- `regionsettings.css`: Owner's fix 3d (2026-11-17): Settings › Regional's place and distance sheets, in the approved Region sheet's style. Sheets are portaled outside `.she…
- `reportsheet.css`: Reporting (Chats, Search and Reports mockups §4).
- `requestdecline.css`: A request whose time has passed fades on the Requests tab (approved mockup, 2026-12-09).
- `requestroles.css`: A request's "Who do you need?" step (owner, 2026-12-15:
- `requestsheet.css`: The Request service sheet: fields sit straight on the sheet, as soft borderless fields like the other modern sheets, not inside a bordered card.
- `safety.css`: Safety steps on an activity (approved drawing, 23 Dec 2026; ADR 0170).
- `safetypages.css`: (no description)
- `savecopy.css`: "Save a copy" (approved drawing "Keep a copy", 23 Dec 2026).
- `scopeart.css`: ADR 0109: the cover and picture themselves, and the controls that change them.
- `scopes.css`: A channel's, community's or the Platform's header (Remaining Screens, 3):
- `scopesheets.css`: A channel's or community's Settings, Decisions and Vote sheets (Channel Pictures mockups §2–3):
- `search.css`: Search (Remaining Screens, 5): a rounded field, the type filter as chips, results as feed-style rows.
- `searchoverlay.css`: The full-screen search (Chats, Search and Reports mockups §3).
- `settingrows.css`: As drawn: who you are, then one row per setting with its value and a chevron.
- `settings.css`: Settings (owner approved 2026-11-13): grouped rows as phone settings usually are: a small caps label over each soft group, one setting per row with i…
- `share.css`: Distribution rule on Take part (ADR 0141, mockup approved 2 Dec).
- `sharesheet.css`: One share sheet everywhere (Owner Notes Mockups §6):
- `sheets.css`: Sheets (owner, 2026-11-14: "message creation needs some work"): the New message sheet takes the soft fields and the segmented switch. Sheets are port…
- `software.css`: A software project's Take part as drawn (Invites, Help Requests and Software Screens, 3):
- `spaceart.css`: A space's page header (ADR 0117, Details Header Mockups B):
- `stepbuttons.css`: One way to go back, go on or leave (ADR 0192, drawings docs/mockups/step-buttons.html):
- `stock.css`: What a project produced, under the Activity calendar (ADR 0141, mockup 9 Dec):
- `takedowns.css`: Moderators removing child abuse material (Moderator powers drawings, 24 Dec 2026, ADR 0184):
- `takepart.css`: Take part and Details (ADR 0099): overrides of the ported governance.css, plans.css and detail.css. The phase strip is a thin progress line with the…
- `takepartviews.css`: Take part's Activity phase (mockup B, owner 2026-12-02):
- `things.css`: Commons items, loans and funds as rows and cards (drawing "Links and commons, tidied", owner 23 Dec 2026), in place of the number tables.
- `timezone.css`: Settings > Display timezone: a filter box and one row per zone with its offset.
- `tokens.css`: UX pass tokens (docs/plans/UX.md). Loaded after app.css and the ported styles.
- `topbar.css`: The top bar (ADR 0103): the logo, a search field you can type in straight away, and the Networks, Map and Activity buttons together in one soft capsu…
- `updatecard.css`: The update notice on a computer (ADR 0177):
- `updatesheet.css`: The Update sheet in the one vote sheet's style (owner, 2026-11-18):
- `values.css`: Values in the Proposal phase (Plan, Phase and Feedback Screens, 2):
- `votecards.css`: An open vote as one soft card with a bar (Polish Pass mockups, 2026-11-16):
- `wizarddock.css`: The plan wizard's footer is StepButtons (ux/stepbuttons.css), clear of the phone's edge (ADR 0099; owner, 2026-11-23:

<!-- INVENTORY:END -->
