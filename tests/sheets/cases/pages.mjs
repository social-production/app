// Parts of pages that need a lot of voting before they show on a real network: the commons, a
// project's code, what it produced, and a closed one.
import '#lib/components/styles/detail.css';
import '#lib/components/styles/feed.css';
import '#lib/components/styles/settings.css';
import '#lib/components/styles/ux/share.css';
import { connection } from '#lib/stores/connection.svelte.ts';
import { click, nothing } from '../tools.mjs';
import * as s from '../sample.mjs';
import BorrowHost from '#lib/features/borrow/BorrowHost.svelte';
import { mount, unmount } from 'svelte';

const signedIn = () => {
  s.fillCommons(true);
  connection.current = { status: 'connected', node: 'x', agent: 'maria' };
};
/** The page that opens the borrowing form, as the shell has it. */
let host = null;
const withBorrowing = async () => {
  signedIn();
  if (host) await unmount(host);
  host = mount(BorrowHost, { target: document.body });
};
/** A project's bar, with the back button on or off as Settings has it (`localStorage` is empty here). */
const bar = (more, status = 'connected') => ({
  before: () => (signedIn(), void (status === 'connected' || (connection.current = { status }))),
  props: () => ({
    detail: {
      id: 'p1', project: { ...project, id: 'p1', phase: 'phase-2', stage: 'Plan', audience: 'public', demand: 9, opposition: 0, mySignal: null, ...more },
      openProposals: [], names: s.names, phaseLabel: (id) => id, viewerVotes: true, joining: false, canPropose: true, signal: async () => {}, requestToggleJoin: nothing,
    },
    onOpenMembers: nothing, onEdit: nothing, onUpdate: nothing,
  }),
});
const tab = (n) => ({ before: signedIn, act: () => click('.nat-tabs [role=tab]', n) });
const project = { id: 'm1', governance: 'collaborative', amMember: true, amOrganizer: false, networkSeed: 's1', members: ['maria', 'sam', 'leila'], updates: [1, 2], lineage: {}, charter: s.charter };
const taken = { wrap: ['main-frame', 'project-detail', 'page', 'hero-card'], popup: false };
const sw = {
  names: s.names, activeId: null, open: nothing,
  governance: {
    repositoryUrl: 'https://github.com/example/courier-routes', mergers: [{ agent: 'leila', source: 'vote' }], candidates: ['sam'], capabilityRequests: [],
    repositoryRequests: [], canPropose: true, platform: false,
    pullRequests: [s.pull('approval'), { ...s.pull('awaiting-merge'), id: 'pr2', title: 'Group drops by street', pullRequestId: '#41' }],
  },
};
const closing = s.proposal({ kind: { Phase: { to: 'phase-7', reason: 'We walked, and it was lovely. Same time next year.' } }, status: 'Passed', closedAt: s.micros(-9e7) });

export default [
  {
    id: 'commons', name: 'The commons page', of: 'features/assets/AssetsPage.svelte', load: () => import('#lib/features/assets/AssetsPage.svelte'), popup: false, wrap: ['main-frame'],
    states: { mine: tab(0), things: tab(1), funds: tab(2), groups: tab(3), holders: tab(4) },
  },
  {
    id: 'feedback-item', name: 'One piece of feedback', of: 'features/feedback/FeedbackItemPage.svelte', load: () => import('#lib/features/feedback/FeedbackItemPage.svelte'), popup: false, bar: true, wrap: ['main-frame'],
    states: {
      'signed in': { before: signedIn, props: { id: 'f1' } },
      'signed out': { before: () => void (connection.current = { status: 'signed-out' }), props: { id: 'f1' } },
    },
  },
  {
    id: 'notifications', name: 'Notifications', of: 'features/notifications/NotificationsPage.svelte', load: () => import('#lib/features/notifications/NotificationsPage.svelte'), popup: false, wrap: ['main-frame'],
    states: { 'a read request': { before: () => (signedIn(), s.wantToFollow('leila')) } },
  },
  {
    id: 'follow-settings', name: 'Settings: follow requests and privacy', of: 'features/settings/FollowSettings.svelte', load: () => import('#lib/features/settings/FollowSettings.svelte'), popup: false, wrap: ['settings-page settings-scope'],
    states: {
      'two waiting': { before: () => s.wantToFollow('leila', 'tom'), props: { me: 'maria', onRequests: nothing } },
      none: { before: () => s.wantToFollow(), props: { me: 'maria', onRequests: nothing } },
    },
  },
  {
    id: 'home-empty', name: 'An empty Home', of: 'features/projects/feed/HomeFeedEmpty.svelte', load: () => import('#lib/features/projects/feed/HomeFeedEmpty.svelte'), popup: false, wrap: ['main-frame', 'feed-page'],
    states: { home: { props: { scope: 'home', hasPlace: true, narrowed: false, search: '', onChoosePlace: nothing, onClear: nothing } } },
  },
  {
    id: 'holder', name: 'A holding body’s page', of: 'features/assets/HoldingBodyPage.svelte', load: () => import('#lib/features/assets/HoldingBodyPage.svelte'), popup: false, wrap: ['main-frame'],
    states: { page: { before: signedIn, props: { id: 'b1' }, ends: true } },
  },
  {
    id: 'commons-tab', name: 'A project’s Commons tab', of: 'features/projects/assets/AssetsTab.svelte', load: () => import('#lib/features/projects/assets/AssetsTab.svelte'), ...taken,
    states: {
      'a group that keeps things': { before: signedIn, props: { project, charter: { ...s.charter, subtype: 'asset-management' } } },
      'any other project, borrowing': { before: withBorrowing, writes: 'done', props: { project: { ...project, id: 'p1' }, charter: s.charter } },
      'any other project, still connecting': { before: async () => (await withBorrowing(), void (connection.current = { status: 'connecting' })), props: { project: { ...project, id: 'p1' }, charter: s.charter } },
      'any other project': { before: signedIn, props: { project: { ...project, id: 'p1' }, charter: s.charter } },
    },
  },
  {
    id: 'code', name: 'A software project’s code', of: 'features/projects/software/SoftwarePanel.svelte', load: () => import('#lib/features/projects/software/SoftwarePanel.svelte'), ...taken,
    states: { open: { props: { sw } } },
  },
  {
    id: 'project-bar', name: 'A project’s bar', of: 'features/projects/detail/ProjectDock.svelte', load: () => import('#lib/features/projects/detail/ProjectDock.svelte'), ...taken, bar: true,
    states: { joined: bar({ mySignal: 'Demand' }), 'not joined': bar({ amMember: false }), 'signed out': bar({ amMember: false }, 'signed-out') },
  },
  {
    id: 'produced', name: 'What a project produced', of: 'features/projects/distribution/StockCard.svelte', load: () => import('#lib/features/projects/distribution/StockCard.svelte'), ...taken,
    states: { list: { before: signedIn, props: { here: { id: 'p1', seed: 's1', name: 'Community kitchen' }, register: nothing, onDropOff: nothing } } },
  },
  {
    id: 'closed', name: 'A closed project', of: 'features/projects/phases/ClosedSummary.svelte', load: () => import('#lib/features/projects/phases/ClosedSummary.svelte'), ...taken,
    states: { read: { props: { detail: { id: 'p1', project, proposals: [closing, s.proposal({ status: 'Passed' })], names: s.names }, onActivity: nothing } } },
  },
  {
    id: 'urgent', name: 'A moderator’s urgent report', of: 'features/urgent/UrgentPage.svelte', load: () => import('#lib/features/urgent/UrgentPage.svelte'), popup: false, wrap: ['main-frame'],
    states: {
      'a report': { before: () => (signedIn(), s.reportUrgent(true)), ends: true },
      nothing: { before: () => (signedIn(), s.reportUrgent(false)) },
    },
  },
  {
    id: 'covered', name: 'Something hidden after enough reports', of: 'components/moderation/CoveredNote.svelte', load: () => import('#lib/components/moderation/CoveredNote.svelte'), popup: false, wrap: ['main-frame', 'project-detail', 'page', 'hero-card'],
    states: { read: {} },
  },
  {
    id: 'phone-storage', name: 'Network on Android: This device', of: 'features/network/PhoneStorage.svelte', load: () => import('#lib/features/network/PhoneStorage.svelte'), popup: false, wrap: ['main-frame', 'network-page'],
    states: {
      helping: { before: () => s.charge() },
      off: { before: () => s.charge({ on: false, copyBytes: 0, state: 'waiting' }) },
      full: { before: () => s.charge({ state: 'full', copyBytes: 5 * 1024 ** 3 }) },
      'asks: remove the copy': { before: () => s.charge({ on: false }), act: () => click('button.charging-row') },
    },
  },
];
