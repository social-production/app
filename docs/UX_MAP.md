# UX map: where every screen, dock, sheet, card and button lives

The index for UX and modernisation work. The guide is written by hand: the shell, each
screen's anatomy, and the shared parts (docks, sheets, cards, buttons, marks, styles). Below
it, the **inventory** lists every route, every Svelte component and every stylesheet under
`ui/src` with its one-line purpose. `scripts/ux-map.py` generates the inventory from each
file's first doc comment, and `scripts/check-fast.sh` fails when it is out of date. So a new
file can't be missed: run `python3 scripts/ux-map.py` and commit the doc with it.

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
- **Joined capsules:** docks and toolbars share one look. The rules are in `ux/dock.css` and
  `ux/dockjoin.css` (segments, the narrow "tight" mode).
- **Buttons under a form or steps (ADR 0192):** `StepButtons`, or a sheet's `.sheet-actions`, both styled by
  `ux/stepbuttons.css`: Back left, main action right. The × at the top is the only way out; no Cancel.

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
| Create button and its type picker | `components/shell/CreateFab.svelte`, `components/create/TypeSelector.svelte` | `fab.css` |
| "Sign in to …" notice | `features/shell/AuthActionNotice.svelte`, `stores/authNotice.svelte.ts` | `notice.css` |
| Channel and community discovery sheet | `features/shell/ScopeDiscoverSheet.svelte` | `ux/discover.css` |
| Share sheet host | `features/shell/ShareHost.svelte`, then `components/overlay/ShareSheet.svelte` | `ux/sharesheet.css` |
| Photo crop host | `features/shell/PhotoCropHost.svelte`, then `components/overlay/ImageCropper.svelte` | `ux/cropper.css` |
| Search overlay | `features/search/SearchOverlay.svelte` | `ux/searchoverlay.css` |
| Map panel and full map | `features/map/MapHost.svelte`, `MapPanel.svelte` | `ux/mapfull.css`, `ux/mappins.css` |
| Calls | `features/calls/CallHost.svelte`, `components/calls/CallControls.svelte` | `calls.css` |
| Back buttons | `components/BackButton.svelte`, `stores/backButtons.svelte.ts` | `ux/backbuttons.css` |

## Screens

The route table in the inventory gives every URL's page file and the feature it mounts.

- **Home feed (`/`):** `features/projects/feed/ProjectFeed.svelte`, with:
  - the header and filters: `FeedHeader`, `FeedFilterBar` and `FeedFilterSheet`;
  - Region controls: `RegionControls`;
  - the empty state: `HomeFeedEmpty`;
  - state: `homeFeedState`, `feedState` and `regionState`.
- **Detail pages** (`/projects/[id]`, `/events/[id]`): `features/projects/detail/ProjectDetail.svelte`.
  - Header: `SpaceArtHeader` (cover and picture) and `ContextPanel` (facts:
    `components/detail/*`).
  - Tabs: `components/DetailTopTabs.svelte`.
  - **Take part** tab: `ParticipationPanel`. It holds:
    - `PhaseStepper` and `DetailPhaseContext`;
    - the phase body: `PlanPhase`, `ActivityPhase`, `ValuePhase` or `ClosedSummary`;
    - `PhaseChangeSection`;
    - the toolbar: `components/governance/PhaseWorkToolbar.svelte`.
  - Chat tab: `ProjectChat`, then `components/chat/ChatPanel.svelte`.
  - Links tab: `LinksTab`, then `components/links/*`.
  - History tab: `ProjectHistory`, then `components/governance/HistoryTab.svelte`.
  - Members: `features/projects/members/MembersPage.svelte`.
  - Edit: `ProposeEditSheet`. Updates: `components/overlay/UpdateSheet.svelte`.
- **Request detail (`/help-requests/[id]`):** `features/projects/help/HelpRequestDetail.svelte`,
  with the dock `HelpRolesDock`.
- **Post and thread pages** (`/posts/[id]`, `/threads/[id]`):
  `features/projects/discussions/DiscussionPage.svelte`.
  - Post: `PostHeader` and `PostCommentView`.
  - Thread: `ThreadOverview`.
  - Comments: `components/discussion/*`. Dock: `DiscussionActions`.
- **Channels, communities and #platform** (`/channels/[slug]`, `/communities/[slug]`,
  `/platform`): `features/projects/scopes/ScopePage.svelte`.
  - Header: `ScopeHeader`.
  - Sheets: `ScopeSettingsSheet` and `ScopeVoteSheet`.
  - The moderator board: `components/board/*`.
- **Create flows (`/create/*`):**
  - Project: `features/projects/create/CreateProject.svelte` (`createState`).
  - Event: `CreateEvent.svelte` (`eventCreateState`).
  - Request: `help/CreateHelpRequest.svelte`.
  - Post and thread: `discussions/CreatePost.svelte` and `CreateThread.svelte`.
  - Channel and community: `scopes/CreateScope.svelte`.
  - Shared steps: `components/create/*`.
- **Wizards:**
  - Plans: `components/plans/PlanWizard.svelte` (shell `PlanWizardShell`).
  - Activities: `components/activities/ActivityWizard.svelte`.
  - Software: `features/projects/software/SoftwareWizard.svelte`.
  - Styles: `ux/wizarddock.css`, `ux/createsteps.css` and `ux/activitywizard.css`.
- **Messages (`/messages`):** `features/messages/MessagesPage.svelte`.
  - Conversation: `ConversationView`, `ChatHeader` and `ChatMenus`.
  - Group info: `ChatAboutPage`. New chat: `NewMessagePage`.
  - Parts: `components/messages/*`.
- **Profile** (`/profile`, `/profile/[agent]`): `features/people/ProfileView.svelte`, with:
  - the hero: `components/people/ProfileHero.svelte`;
  - `ProfileMenu`, `EditProfileSheet` and `TrustSheets`;
  - the bot review card: `BotReviewCard`;
  - the feed under it: `features/projects/feed/ProfileFeed.svelte`.
- **Other pages:**
  - Settings: `features/settings/SettingsPage.svelte`. Each section is its own `*Settings`
    file, built from `components/settings/*`.
  - Notifications: `features/notifications/NotificationsPage.svelte`, with cards in
    `components/cards/NotificationCard.svelte`.
  - Search: `features/search/SearchPage.svelte`.
  - People: `features/people/PeoplePage.svelte`.
  - Invites: `features/invites/InvitesPage.svelte`.
  - Feedback: `features/feedback/*`.
  - About and Get the app: `features/about/*`.
  - Onboarding and sign-in: `features/account/*`.
  - Health: `features/health/HealthPanel.svelte`.

## Docks and toolbars (the bar at the bottom of a detail page)

| Dock | File | Used on |
| --- | --- | --- |
| The frame every detail dock sits in (portal target `#detail-participation-actions`) | `components/DetailActionDock.svelte` | all detail pages |
| Project/event dock: Support/Oppose, Join, Share, ⋯ | `features/projects/detail/ProjectDock.svelte` (+ `JoinActions`, `DetailShare`, `DockMore`) | project, event |
| Take part dock (votes in progress, join) | `features/projects/detail/ParticipationDock.svelte`, `components/governance/VoteDock.svelte` | Take part tab |
| Take part toolbar: `+ Add`, Requests, Phase ▾ (portalled into the dock) | `components/governance/PhaseWorkToolbar.svelte`, `AddMenu.svelte`, `PhaseMenu.svelte` | Take part tab |
| Phase moves and repository votes sheet | `components/governance/PhaseMoveSheet.svelte` | Phase ▾ |
| Request roles dock | `features/projects/help/HelpRolesDock.svelte` | request detail |
| Post/thread dock | `features/projects/discussions/DiscussionActions.svelte` | post, thread |
| Collective service requests (Request ▾ / Requests ▾) | `features/projects/requests/CollectiveRequests.svelte` | services |
| Join/follow split button with count | `components/MembershipSplitButton.svelte` | scopes, profiles |
| Round green `+` | `components/RoundPlusButton.svelte` | toolbars |

Styles: `ux/dock.css`, `ux/dockjoin.css`, `ux/dockmore.css` and `ux/takepart.css`.

## Sheets and popups

- **The base:** every popup builds on `components/overlay/OverlaySheet.svelte`.
  - Close is the footer × on phones; on a computer a round × in the top right corner, with plain buttons at the bottom right (`ux/desktopsheets.css`).
  - Actions go in `.sheet-actions`.
  - Confirms use `ConfirmDialog.svelte`.
- **Shared sheets in `components/overlay/`:**
  - `EditSheet` and `UpdateSheet`
  - `PeopleSheet` (members, followers)
  - `ScopeSheet`
  - `ShareSheet`, `ShareActions`, `ShareOutside` and `ShareUserMenu`
  - `PhotoViewer` (zoom and pan)
  - `ImageCropper`
- **Vote sheets** (phase, edit, update, plan, PR, merge, capability) share one layout:
  `components/governance/VoteDecisionBody.svelte`, `VoteTally`, `VoteChoiceBar` and
  `VoteKicker`.
- **Other sheets:**
  - Plans: `PlanSheet`.
  - Pull requests: `PullRequestSheet`.
  - Requests: `RequestsSheet`, `RequestComposer` and `RequestSettingsSheet`.
  - QR cards: `features/projects/qrcard/QrCardSheet.svelte`.
  - Directions and places: `features/map/DirectionsSheet.svelte` and `PlaceSheet`.
  - Reports: `components/moderation/ReportComposer.svelte`.
  - Feedback: `components/feedback/FeedbackComposeSheet.svelte`.
  - Values: `components/values/AddValueSheet.svelte`.
  - The board: `components/board/*Sheet.svelte`.
- **Styles:** `ux/sheets.css`, `ux/stepbuttons.css` (the × and the buttons), `ux/desktopsheets.css` (computers), `ux/decisionsheet.css`,
  plus one file per sheet (`ux/plansheet.css`, `ux/requestsheet.css` and so on).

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

<!-- INVENTORY:START (generated by scripts/ux-map.py; do not edit by hand) -->

## Inventory

### Routes

| URL | Page file | Mounts |
| --- | --- | --- |
| `/` | `ui/src/routes/+page.svelte` | `account/NotifyOffer`, `account/PasskeyOffer`, `projects/feed/ProjectFeed` |
| `/about` | `ui/src/routes/about/+page.svelte` | `about/AboutPage` |
| `/assets` | `ui/src/routes/assets/+page.svelte` | `account/AccountGate`, `assets/AssetsPage` |
| `/assets/bodies/[id]` | `ui/src/routes/assets/bodies/[id]/+page.svelte` | `account/AccountGate`, `assets/HoldingBodyPage`, `projects/scopes/ScopeTagsStep` |
| `/assets/guide` | `ui/src/routes/assets/guide/+page.svelte` | `account/AccountGate`, `assets/HoldingGuidePage` |
| `/calendar` | `ui/src/routes/calendar/+page.svelte` | `account/AccountGate`, `calendar/CalendarPage` |
| `/channels/[slug]` | `ui/src/routes/channels/[slug]/+page.svelte` | `account/AccountGate`, `projects/scopes/ScopePage` |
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
| `/profile` | `ui/src/routes/profile/+page.svelte` | `account/AccountGate`, `people/OwnProfile`, `projects/feed/ProfileFeed` |
| `/profile/[agent]` | `ui/src/routes/profile/[agent]/+page.svelte` | `account/AccountGate`, `people/ProfileView`, `projects/feed/ProfileFeed` |
| `/projects/[id]` | `ui/src/routes/projects/[id]/+page.svelte` | `account/AccountGate`, `projects/detail/ProjectDetail` |
| `/search` | `ui/src/routes/search/+page.svelte` | `search/SearchPage` |
| `/settings` | `ui/src/routes/settings/+page.svelte` | `account/AccountGate`, `settings/SettingsPage` |
| `/threads/[id]` | `ui/src/routes/threads/[id]/+page.svelte` | `account/AccountGate`, `projects/discussions/DiscussionPage` |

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
- `LeaveDialogs.svelte`: Signing out of the app (ADR 0092): the wait until other computers hold the account, and the warning before leaving without that.
- `LeaveSummary.svelte`: What deactivating takes away and what stays on the network (ADR 0133, approved mockup):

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
- `RequestRows.svelte`: Requests to use assets: what, when, and a Vote link while one is open. The whole row opens the vote, or the hand-over once it passed (owner, 24 Dec 2…
- `StandingDot.svelte`: A holding body's standing as a coloured dot and a word.
- `ThingFilters.svelte`: Search, and one tap a filter: only kinds that are here, and whether it is free now. The two can be on together; All clears both.
- `ThingPic.svelte`: A commons item's own photo, or the picture for its kind while it has none (approved drawing "A project's Commons tab", 24 Dec 2026).
- `ThingRows.svelte`: Commons items as rows: its photo or its kind's picture, its name, who keeps it (on the network's list) or how its description starts, and in words wh…
- `ThingSheet.svelte`: One commons item's details, over the list it was tapped in (owner, 23 Dec 2026:

#### `ui/src/lib/components/board/`

- `BoardConfirmSheet.svelte`: One question before volunteering, withdrawing or stepping down (Platform and Moderators mockups §3), with this week's real numbers, so nobody joins o…
- `BoardHowSheet.svelte`: How moderators work (Platform and Moderators mockups §3):
- `BoardRow.svelte`: One person on the Moderators sheet (mockup approved 2026-11-19):
- `NetworkVoteSheet.svelte`: What a network vote is (Platform and Moderators mockups §1, §4; ADR 0095):
- `PlatformBoardPanel.svelte`: The Moderators sheet (Platform and Moderators mockups §2, ADR 0095):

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
- `ChatEmpty.svelte`: A chat with no messages: its empty line, or skeleton rows while it loads (no copy yet).
- `ChatNote.svelte`: web's centred chat lines: a finished call ("Voice call · 4:12", ADR 0051) or a leave ("<name> left the group.").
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
- `HeldVoteBar.svelte`: The bar a final vote waits behind for five seconds, with Undo; and a vote that didn't go through, with Try again (ADR 0190).
- `HistoryTab.svelte`: web's ProjectHistoryTab / EventHistoryTab:
- `PhaseMenu.svelte`: web's PhaseMenu: every phase move behind one button, so the bar keeps one clear work action.
- `PhaseMoveSheet.svelte`: "Advance to Activity", "Return to Proposal", "Close project".
- `PhaseStepper.svelte`: web's DetailPhaseStepper: the project's phases, earlier ones complete, the current one marked.
- `PhaseWorkToolbar.svelte`: web's PhaseWorkToolbar: a phase's work actions ("Add plan") and the Phase ▾ menu, moved into the Take part dock (`#detail-participation-actions`). Th…
- `VoteChoiceBar.svelte`: web's VoteChoiceBar: No, then Yes, neither side pushed (ADR 0190). Votes are final (ADR 0033), so once cast it says how you voted. On a card it is th…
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
- `LoadingLine.svelte`: Owner's fix 3b: a thin brand line under the top bar while a page's data loads. Render it beside a skeleton; several at once draw as one (they share t…
- `OpeningScreen.svelte`: Owner's fix 3c (option A), without the status line (owner, 2026-12-15):
- `SkeletonDetail.svelte`: A detail page while it loads (owner, 2026-11-18:
- `SkeletonRows.svelte`: Owner's fix 3b: grey rows in the shape of what is coming, so the page doesn't jump when it arrives. `card` is a feed card (header, title, two lines);…
- `StartingNote.svelte`: Above a skeleton: why it is taking minutes, when the server has just restarted (`on` is the `indexWait` store's).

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
- `GroupAddPeople.svelte`: Add people, on a group's page for its managers:
- `GroupFace.svelte`: A group's photo on its page; managers get a camera button and Change photo (ADR 0122).
- `GroupInfoSheet.svelte`: A group's page, as the Rail and Group Chat mockup §3 draws it (owner 2026-11-25):
- `GroupMemberRow.svelte`: One member on a group's page: face, name, Manager pill, and for a manager a ⋮ with a floating menu (Make manager or Stop managing, View profile, Remo…
- `PinBar.svelte`: web's Telegram-style pin bar: shows the newest pin; each tap jumps to it and moves on to the next older one. People who may pin can unpin from here.
- `SaveCopySheet.svelte`: Messages nobody online has right now.
- `SuggestionList.svelte`: web's SuggestionList with avatars: people matching what was typed.

#### `ui/src/lib/components/moderation/`

- `CardReport.svelte`: web's ReportControl on a feed card: the index's state, the card's author and link.
- `ReportComposer.svelte`: Reporting (Chats, Search and Reports mockups §4):
- `ReportControl.svelte`: web's ReportControl (ADR 0071): the ⋮ menu on a card or a detail header, and the report composer. Cards pass the index's state; the open report itsel…
- `ReportMenu.svelte`: web's ReportMenu: the ⋮ trigger (with "Under review" / "Hidden" beside it while a report is open) and its dialog: Copy link and Report, or the open r…
- `RestrictionNotice.svelte`: web's ModerationRestrictionNotice: on a hidden item's own page the title (and a thread's or post's body) blurs behind the serious-harm notice until t…

#### `ui/src/lib/components/network/`

- `HelpCard.svelte`: One way to help (drawing "Helping the network"):
- `NetworkOverview.svelte`: The Network page's Network tab (ADR 0132; owner's mockup, 2026-12-02):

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
- `PlanReviewSummary.svelte`: Your answers on one page before the final vote (Plan review mockup §3):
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
- `SettingChoice.svelte`: A setting with a few choices: a row showing the current one, and a small sheet listing them (a coloured dot beside each when it has a `swatch`). Choo…
- `SettingPanel.svelte`: A setting that needs more than a list of choices:
- `SettingRow.svelte`: One setting as a row (Settings as drawn, 2026-11-13):
- `SettingSwitch.svelte`: A setting that is on or off, as a row: its name at the left, a switch at the right (Remaining Screens, Settings). `note` is one quiet line under the…

#### `ui/src/lib/components/shell/`

- `CreateFab.svelte`: A short tag after the label ("NEW"); the item is tinted.
- `LeftRail.svelte`: Invites waiting for an answer (web's unreadCounts.invites).
- `MobileBottomNav.svelte`: Signed out: Sign up in the middle of the bar, a plain icon cell like the rest (ADR 0126).
- `MobileMoreSheet.svelte`: The phone "More" tab's menu (ADR 0098): a floating panel above the nav capsule with web's MobileMoreSheet links (profile or sign in, Settings, About)…
- `RailLinkRow.svelte`: (no description)
- `SignInToCreate.svelte`: Signed out, the create + explains instead of jumping to sign-up (owner, 2026-11-23):
- `SvgGlyph.svelte`: eslint-disable-next-line svelte/no-at-html-tags -- static, trusted markup from panelIcons.ts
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
- `NotifyOffer.svelte`: Push notifications offered once per device (Owner Notes Mockups §8), in the passkey offer's style and after it:
- `OnboardingPage.svelte`: web's /onboarding: sign up or log in; once signed in, back to the page that sent you (`?next=`, a path on this site only), else the feed.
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

- `BorrowHost.svelte`: An item's Borrow button (`sp:borrow` from ThingSheet) opens here, over whatever page it is on:
- `BorrowSheet.svelte`: Borrow the item you tapped (owner, 23 Dec 2026):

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
- `MeetingPointSheet.svelte`: Become a meeting point (ADR 0094's bootstrap server, ADR 0168):
- `NetworkPage.svelte`: More › Network (mockup B, owner 2026-12-02; ADR 0132):
- `PushRelays.svelte`: Network › Push relays (ADR 0150): the always-on nodes that wake people whose app is closed. Everyone votes on them like holding bodies; a relay only…
- `StartSwitch.svelte`: Network › This device, desktop only (ADR 0168):
- `UpdateOffer.svelte`: The installed app says when a newer one is out (ADR 0177), as it opens and when you come back to it.
- `WakePhonesSheet.svelte`: Offer this computer to wake people's phones (a push relay, ADR 0150).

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
- `ProfileBlockSheet.svelte`: The profile's Block sheet, driven by its `ProfileBlock` (ADR 0133).
- `ProfileMenu.svelte`: The ⋮ on a profile (owner, 2026-11-24), opening the chat header's floating menu:
- `ProfileView.svelte`: web's profile page (hero, Message, Vouch); `children` is the person's feed under it.
- `TrustSheets.svelte`: web's Trust sheet (Vouchers / Bot marks tabs) and the "Mark … as a possible bot?" confirm.

#### `ui/src/lib/features/projects/assets/`

- `AssetsTab.svelte`: A project's Assets tab (ADR 0136, approved drawing "Links and commons, tidied", owner 23 Dec 2026):
- `CommonsItem.svelte`: An item opened in the Commons tab of the project that keeps it:
- `DonateHost.svelte`: A feed card's Donate (`sp:donate` from FundLine):
- `FundDonate.svelte`: The Assets tab's Donate sheet: the fund's holding body, you, and sharing as a post.
- `HandOverSheet.svelte`: A request's hand-over (approved mockup "Handover", 3 Dec; ADR 0136, 0138):
- `RecordGiftSheet.svelte`: Record a gift (approved mockup "Group", 3 Dec; ADR 0136):
- `RecordPaymentSheet.svelte`: A purchaser records a payment their holding body's account shows, or a refund it paid (ADR 0139:
- `RequestAssetSheet.svelte`: Borrow from the commons (approved mockup "Request", 3 Dec; ADR 0136):
- `StartFundSheet.svelte`: Start a fund (approved mockup "Fund", 3 Dec; ADR 0136):

#### `ui/src/lib/features/projects/create/`

- `CreateEvent.svelte`: web's CreateEventPage: basics → audience → tags (public) or who + control (private) → location → plan (organizer-controlled) → overview. A public eve…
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
- `AuthActionNotice.svelte`: web's AuthActionNotice, now only for why an account was signed out; a guest who tries something that needs an account goes straight to the sign-up pa…
- `HeldVoteHost.svelte`: Votes that can still be undone (ADR 0190):
- `PhotoCropHost.svelte`: The one crop screen for a person's photo and cover; pages ask for it with `cropPhoto` (stores/photoCrop).
- `RailWeek.svelte`: The rail's "This week" card (ADR 0155): the week's days with dots, and your next two things; a day or the calendar button opens My calendar there.
- `RightRailPanel.svelte`: Your activity (Screen Review §1, owner 2026-11-18):
- `ScopeDiscoverSheet.svelte`: web's ScopeDiscoverSheet (left rail "Discover"), as drawn (Plan, Phase and Feedback Screens, 6):
- `ShareHost.svelte`: The share sheet cards and comments open (Owner Notes Mockups §6).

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
- `chat.css`: Chat bubbles and the message bar (owner approved 2026-11-13):
- `chatabout.css`: A chat's page (Chats, Search and Reports mockups §2):
- `chathead.css`: An open chat's header as Telegram draws it (owner, 2026-11-16, Chats mockups v2):
- `chatmenus.css`: The chat menu (⋮ on a chat, a row's long press) and a message's menu as one floating card:
- `chattop.css`: The top of a long chat: older messages on their way, or its start (ADR 0171).
- `choicerows.css`: Choice rows (Edit, Plan and Meetup mockups, owner 2026-11-24):
- `commentedits.css`: Photos in comments, and editing or deleting your own (ADR 0151).
- `commentreply.css`: Comments with their author's photo, one composer that a bar points at a comment, the comment being answered outlined, and "Sending…" (Profiles and Co…
- `commentrow.css`: "Commented" rows and the context line over a followed person's card (Profiles and Comments mockups §1, §3; ADR 0107).
- `comments.css`: Comments on posts (ADR 0100): flat, Twitter-style rows. An avatar column, the name and time, the comment; replies sit at the same level under their p…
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
- `loading.css`: Owner's fixes 3b and 3c (2026-11-17, mockup approved):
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
