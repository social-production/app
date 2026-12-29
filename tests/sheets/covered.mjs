// Is every sheet of the app in the gallery? Reads the components, so a new one can't be forgotten.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export const SHEET =
  /<(OverlaySheet|CreateSheet|EditSheet|PlanWizardShell|ConfirmDialog|TakeDialog|StepButtons|dialog|footer)\b|class="[^"]*sheet-actions|role="(alert)?dialog"/;

/** What the pictures show through another one, or can't show; and why. */
export const ELSEWHERE = {
  'components/overlay/OverlaySheet.svelte': 'the frame of every sheet',
  'components/overlay/StepButtons.svelte': 'the buttons of every sheet',
  'components/overlay/LeaveDialog.svelte': 'seen in "New project" and "Edit group", asks: unsaved',
  'components/overlay/EditSheet.svelte': 'seen in "Propose an edit"',
  'components/create/CreateSheet.svelte': 'the frame of every create flow',
  'components/create/PolicyNotice.svelte': 'seen in "New project", the direct-use rule',
  'components/plans/PlanWizardShell.svelte': 'the frame of the activity and software wizards',
  'components/board/BoardConfirmSheet.svelte': 'seen in "Moderators", asks',
  'components/board/BoardHowSheet.svelte': 'seen in "Moderators", how it works',
  'components/settings/SettingPanel.svelte': 'seen in "Account settings" and "Area and distance"',
  'components/governance/VoteChoiceBar.svelte': 'the No and Yes of every vote sheet',
  'features/projects/distribution/TakeDialog.svelte': 'seen in "A batch’s list and hand-out", asks: how much',
  'features/map/PlaceSheet.svelte': 'seen in "Map filters, place and links", place',
  'features/messages/NewGroupName.svelte': 'seen in "New group", name',
  'components/chat/ChatPanel.svelte': 'its question is "Are you sure?", delete a message',
  'features/projects/discussions/DiscussionPage.svelte': 'its questions are "Are you sure?", delete',
  'features/projects/detail/ProjectDetail.svelte': 'its question is "Are you sure?", leave a project',
  'components/shell/GuestLook.svelte': 'a small panel on computers, not a sheet; tests/e2e/guest-look.mjs opens it',
  'features/projects/feed/FeedLook.svelte': 'a small panel on computers, not a sheet; tests/e2e/feed-look.mjs opens it',
  'features/calls/CallHost.svelte': 'the call screen stays as it is (owner)',
};

/** Files with a sheet that no case names, and names that are no longer files. */
export function missing(lib, sheets) {
  const files = readdirSync(lib, { recursive: true }).filter((f) => f.endsWith('.svelte'));
  const named = sheets.flatMap(({ of }) => of.split(', '));
  const known = (file) => file in ELSEWHERE || named.some((n) => file === n || file.endsWith(`/${n}`));
  return [
    ...files.filter((f) => SHEET.test(readFileSync(join(lib, f), 'utf8')) && !known(f)).map((f) => `${f} has a sheet that isn’t in tests/sheets/cases`),
    ...[...named, ...Object.keys(ELSEWHERE)].filter((n) => !files.some((f) => f === n || f.endsWith(`/${n}`))).map((n) => `tests/sheets names ${n}, which is gone`),
  ];
}
