import '#lib/components/styles/service-requests.css';
import '#lib/components/styles/values.css';
import { click, did, nothing, photo, type } from '../tools.mjs';
import * as s from '../sample.mjs';
import { RegionFeedState } from '#lib/features/projects/feed/regionState.svelte.ts';
import { authNotice } from '#lib/stores/authNotice.svelte.ts';

/** The Region feed, near Fitzroy. */
const regionFeed = () => {
  const region = new RegionFeedState(() => ({ sort: 'trending', window: 'all' }));
  region.follow({ lat: -37.8, lon: 144.98, place: 'Fitzroy', radius: '25' });
  return { feed: { shownScope: 'region', window: 'all', sort: 'trending', audience: 'popular', region }, signedIn: true, filter: [], open: true };
};
/** A channel or community you joined. */
const joined = (isPrivate) => ({
  s: {
    scope: { ...s.scopes[0], id: 'c1', handle: 'garden-crew', isPrivate }, project: { amMember: true, members: ['maria', 'sam'], charter: s.charter, governance: 'collaborative' },
    platform: false, joining: false, toggleJoin: did('toggleJoin'),
  },
  art: { coverUrl: null, pictureUrl: null }, kind: isPrivate ? 'community' : 'channel', waiting: 0, invitePanel: nothing,
  membersOpen: false, inviteOpen: false, settingsOpen: false, boardOpen: false, onVotes: nothing,
});
/** Someone's own request to a service, still open. */
const asked = {
  state: { loaded: true, error: '', busy: false, names: s.names, shown: [{ id: 'q1', title: 'Fix my gate', body: 'The hinge broke.', requester: 'maria', status: 'open', createdAt: s.micros(-9e7), startsAt: null, endsAt: null, declineReason: '' }], decide: did('decide') },
  reviewer: false, requestsOff: false, highlighted: null, chatOf: () => null,
};
const update = { open: true, pending: false, message: undefined, projectTitle: 'Community kitchen', onSubmit: nothing, onClose: nothing };
const value = (mine) => ({
  value: { id: 'w1', author: 'sam', createdAt: s.micros(-9e8), label: 'Uses unused space', importanceScore: 7.4, voteCount: 5, activeImportanceVote: mine },
  authorName: 'sam', canVote: true, onVote: nothing,
});
const report = (more) => ({ open: true, itemLabel: 'post', pending: false, error: '', reason: 'spam', description: '', onClose: nothing, onSubmit: nothing, ...more });
const menu = (more) => ({
  itemLabel: 'post', moderation: 'visible', report: null, open: true, pending: false, copyUrl: 'https://example.org/p', blocked: false, loading: false,
  onToggle: nothing, onClose: nothing, onCopy: async () => true, onCompose: nothing, onVote: nothing, ...more,
});
const reported = (more) => menu({ moderation: 'under_review', report: s.report(more) });
const share = { open: true, title: 'Share', kindLabel: 'Project', subject: 'Community kitchen', url: 'https://example.org/p', contacts: s.contacts, searchContacts: s.findPeople, submitShare: () => new Promise(nothing), onQuote: nothing, onClose: nothing };
const requests = (more) => () => {
  const state = $state({
    composing: false, settingsOpen: false, busy: false, error: '', settingsReason: '', loaded: true, names: s.names, shown: [],
    form: { title: '', body: '', scheduledAt: '', endsAt: '', slot: '' }, settingsForm: { enabled: true, mode: 'both', offSchedule: true }, addPreferredTime: nothing, ...more,
  });
  return { state, scheduleRequired: false, onSend: nothing, current: { enabled: true, mode: 'both', offSchedule: true }, onSave: nothing };
};
const mine = { id: 'q1', title: 'Fix my gate', body: 'The hinge broke.', requester: 'maria', status: 'open', createdAt: s.micros(-9e7), startsAt: null, endsAt: null, declineReason: '' };
const art = { pictureUrl: null, coverUrl: null, coverGone: false, newPicture: null, newCover: null, busy: false, clearStaged: nothing };
const gov = (more) => ({ votable: [], open: [], past: [], loaded: true, busy: false, message: undefined, load: async () => {}, vote: nothing, proposeEdit: async () => false, removeMember: async () => true, ...more });
const settings = (more) => ({
  open: true, kind: 'community', handle: 'fitzroy', description: 'Neighbours in Fitzroy.', isMember: true, gov: gov(), memberName: (a) => a, art, members: s.contacts, onClose: nothing, ...more,
});
const filter = { open: true, title: 'Filter', type: [], sort: 'recent', window: 'all', onType: nothing, onSort: nothing, onWindow: nothing, onClose: nothing };
const confirm = (title, more) => ({ props: { open: true, title, body: 'What it means, in a sentence.', onSettle: nothing, ...more } });
const detail = { project: { audience: 'public', creator: 'sam', amOrganizer: false, charter: s.charter, members: ['sam'] }, members: ['sam', 'leila'].map(s.person), names: s.names, id: 'p1' };

export default [
  {
    id: 'update', name: 'What’s new?', of: 'components/overlay/UpdateSheet.svelte', load: () => import('#lib/components/overlay/UpdateSheet.svelte'),
    states: { empty: { props: update }, written: { props: update, act: () => type('.update-form textarea', 'Twelve bikes fixed.') }, busy: { props: { ...update, pending: true } } },
  },
  {
    id: 'add-value', name: 'Add value', of: 'components/values/AddValueSheet.svelte', load: () => import('#lib/components/values/AddValueSheet.svelte'),
    states: { empty: { props: update }, failed: { props: { ...update, message: 'The network didn’t answer.' } } },
  },
  {
    id: 'about-value', name: 'About a value', of: 'components/values/ValueCard.svelte', load: () => import('#lib/components/values/ValueCard.svelte'),
    states: { read: { props: value(0), act: () => click('.value-more') } },
  },
  {
    id: 'feedback', name: 'Add feedback', of: 'components/feedback/FeedbackComposeSheet.svelte', load: () => import('#lib/components/feedback/FeedbackComposeSheet.svelte'),
    states: { empty: { props: { ...update, message: '' } }, busy: { props: { ...update, message: '', pending: true } } },
  },
  {
    id: 'report', name: 'Report something', of: 'components/moderation/ReportComposer.svelte', load: () => import('#lib/components/moderation/ReportComposer.svelte'),
    states: { empty: { props: report() }, ready: { props: report({ description: 'The same advert five times.' }) }, busy: { props: report({ pending: true }) }, sent: { props: report({ sent: true }) }, 'child abuse': { props: report({ reason: 'child-abuse' }) }, 'child abuse, sent': { props: report({ reason: 'child-abuse', sent: true, told: 3 }) }, 'child abuse, in private': { props: report({ reason: 'child-abuse', hidden: true }) } },
  },
  {
    id: 'report-menu', name: 'A post’s ⋮ menu, and an open report', of: 'components/moderation/ReportMenu.svelte', load: () => import('#lib/components/moderation/ReportMenu.svelte'),
    states: {
      menu: { props: menu({ owned: [{ label: 'Edit', run: nothing }, { label: 'Delete', danger: true, run: nothing }] }), ends: true },
      'vote on a report': { props: reported() },
      voted: { props: reported({ activeVote: 'yes' }) },
      decided: { props: reported({ resolution: 'dismissed' }) },
      'hidden for child abuse': { props: menu({ moderation: 'hidden', report: s.report({ reason: 'child-abuse', resolution: 'hidden', hideQuorum: 2, hideYesShare: 0.66 }) }) },
    },
  },
  {
    id: 'share', name: 'Share', of: 'components/overlay/ShareSheet.svelte', load: () => import('#lib/components/overlay/ShareSheet.svelte'),
    states: { open: { props: share }, picked: { props: share, act: () => click('.share-face', 0) }, 'invite to a private event': { props: { ...share, title: 'Invite to event', kindLabel: 'Event', subject: 'Birthday lunch', submitLabel: 'Invite', onQuote: null }, act: () => click('.share-face', 0) } },
  },
  {
    id: 'scope-list', name: 'A card’s channels and communities', of: 'components/overlay/ScopeSheet.svelte', load: () => import('#lib/components/overlay/ScopeSheet.svelte'),
    states: { list: { props: { open: true, tags: [{ tag: '#food', label: '#food', slug: 'food', kind: 'channel' }], onClose: nothing } } },
  },
  {
    id: 'request-service', name: 'Request service', of: 'features/projects/requests/RequestComposer.svelte', load: () => import('#lib/features/projects/requests/RequestComposer.svelte'),
    states: { empty: { props: requests({ composing: true }) }, busy: { props: requests({ composing: true, busy: true }) } },
  },
  {
    id: 'request-settings', name: 'Request settings', of: 'features/projects/requests/RequestSettingsSheet.svelte', load: () => import('#lib/features/projects/requests/RequestSettingsSheet.svelte'),
    states: { unchanged: { props: requests({ settingsOpen: true }) }, vote: { props: () => ({ ...requests({ settingsOpen: true })(), vote: true }) } },
  },
  {
    id: 'request-mine', name: 'Your own request to a service', of: 'features/projects/requests/RequestList.svelte', load: () => import('#lib/features/projects/requests/RequestList.svelte'), popup: false,
    states: { open: { props: () => ({ ...requests({ shown: [mine] })(), reviewer: false, requestsOff: false, highlighted: 'q1', chatOf: () => null }), ends: true } },
  },
  {
    id: 'scope-settings', name: 'Channel or community settings', of: 'features/projects/scopes/ScopeSettingsSheet.svelte', load: () => import('#lib/features/projects/scopes/ScopeSettingsSheet.svelte'),
    states: {
      settings: { props: settings() },
      changed: { props: settings(), act: () => type('.settings-body textarea', 'Everyone in Fitzroy.') },
      'organizer decides': { props: settings({ isPrivate: true, organized: true, amOrganizer: true, organizerNames: ['maria'] }) },
      decisions: { props: settings({ gov: gov({ open: [s.proposal()] }) }), act: () => click('.sheet-tabs button') },
      'only looking': { props: settings({ isMember: false }) },
    },
  },
  {
    id: 'community-invite', name: 'Join with invite', of: 'features/projects/scopes/CommunityInvitePanel.svelte', load: () => import('#lib/features/projects/scopes/CommunityInvitePanel.svelte'), popup: false, wrap: ['main-frame', 'page', 'hero-card'],
    states: { join: { props: { s: { scope: s.scopes[1], project: null, inviteDraft: '', invitePending: false, inviteFeedback: '' }, onRedeem: nothing, onInvite: nothing } } },
  },
  {
    id: 'signed-out-notice', name: 'Why you were signed out', of: 'features/shell/AuthActionNotice.svelte', load: () => import('#lib/features/shell/AuthActionNotice.svelte'), popup: false,
    states: { shows: { before: () => void (authNotice.message = 'This account was deleted, so you were signed out.') } },
  },
  {
    id: 'remove-member', name: 'Remove someone from a community', of: 'features/projects/scopes/ScopeWhoDecides.svelte', load: () => import('#lib/features/projects/scopes/ScopeWhoDecides.svelte'), popup: false,
    states: {
      asks: {
        props: { organized: true, direct: true, isMember: true, organizerNames: ['maria'], members: s.contacts, gov: gov(), onChanged: nothing }, ends: true,
        act: async () => (await type('.governance input', 'sam'), await click('.governance .inline-field button')),
      },
    },
  },
  {
    id: 'discover', name: 'Discover channels and communities', of: 'features/shell/ScopeDiscoverSheet.svelte', load: () => import('#lib/features/shell/ScopeDiscoverSheet.svelte'),
    states: {
      list: { props: { open: true, onClose: nothing, onNavigate: nothing } },
      typed: { props: { open: true, onClose: nothing, onNavigate: nothing, initialQuery: 'Seed swap' } },
    },
  },
  {
    id: 'scope-header', name: 'A channel you joined', of: 'features/projects/scopes/ScopeHeader.svelte', load: () => import('#lib/features/projects/scopes/ScopeHeader.svelte'), popup: false, wrap: ['main-frame'],
    states: { channel: { props: joined(false) }, 'asks: leave a private one': { props: joined(true), ends: true, act: () => click('.membership-join') } },
  },
  {
    id: 'my-requests', name: 'Your requests to a service', of: 'features/projects/requests/RequestList.svelte', load: () => import('#lib/features/projects/requests/RequestList.svelte'), popup: false, wrap: ['main-frame', 'project-detail', 'page'],
    states: { list: { props: asked, ends: true }, 'asks: cancel': { props: asked, ends: true, act: async () => (await click('.collapse-toggle'), await click('.vote-chip.negative')) } },
  },
  {
    id: 'project-menu', name: 'A project page’s ⋮ menu', of: 'features/projects/detail/DockMore.svelte', load: () => import('#lib/features/projects/detail/DockMore.svelte'), popup: false,
    states: { service: { props: { noun: 'project', canEdit: true, onEdit: nothing, onUpdate: nothing, onMembers: nothing, onSettings: nothing, onLeave: nothing }, ends: true, act: () => click('.dock-icon') } },
  },
  {
    id: 'region-feed', name: 'The Region feed’s place and filters', of: 'features/projects/feed/FeedHeader.svelte, RegionControls.svelte', load: () => import('#lib/features/projects/feed/FeedHeader.svelte'),
    states: { open: { props: regionFeed } },
  },
  {
    id: 'feed-filter', name: 'Filter the feed', of: 'features/projects/feed/FeedFilterSheet.svelte', load: () => import('#lib/features/projects/feed/FeedFilterSheet.svelte'),
    states: { open: { props: filter } },
  },
  {
    id: 'profile-filter', name: 'Filter a profile', of: 'features/projects/feed/ProfileFeed.svelte', load: () => import('#lib/features/projects/feed/ProfileFeed.svelte'),
    states: { open: { act: () => click('.feed-tune') } },
  },
  {
    id: 'qr-card', name: 'Download a QR card', of: 'features/projects/qrcard/QrCardSheet.svelte', load: () => import('#lib/features/projects/qrcard/QrCardSheet.svelte'),
    states: {
      square: { props: { id: 'p1', charter: s.charter, onClose: nothing } },
      'only the code': { props: { id: 'p1', charter: s.charter, onClose: nothing }, act: () => click('.qr-formats button', 4) },
    },
  },
  {
    id: 'join-first', name: 'Join first?', of: 'features/projects/phases/JoinFirst.svelte', load: () => import('#lib/features/projects/phases/JoinFirst.svelte'),
    states: { asks: { props: { state: { joinFirst: { activity: 'a', role: 0 } }, detail } } },
  },
  {
    id: 'are-you-sure', name: 'Are you sure?', of: 'components/overlay/ConfirmDialog.svelte', load: () => import('#lib/components/overlay/ConfirmDialog.svelte'),
    states: {
      'leave a project': { ...confirm('Leave Community kitchen?', { confirmLabel: 'Leave', danger: true }), ends: true },
      'delete a post, thread or comment': { ...confirm('Delete this post?', { confirmLabel: 'Delete', danger: true }), ends: true },
      'delete a message': { ...confirm('Delete this message?', { confirmLabel: 'Delete', danger: true }), ends: true },
      'make it public': confirm('Make it public?', { confirmLabel: 'Propose going public' }),
    },
  },
  {
    id: 'members', name: 'People in a project', of: 'features/projects/members/MembersPage.svelte', load: () => import('#lib/features/projects/members/MembersPage.svelte'), popup: false,
    states: { list: { props: { detail, invites: null, onClose: nothing } } },
  },
  {
    id: 'photo', name: 'Looking at a photo', of: 'components/overlay/PhotoViewer.svelte', load: () => import('#lib/components/overlay/PhotoViewer.svelte'),
    states: { one: { props: () => ({ url: photo(), onClose: nothing }) }, several: { props: () => ({ url: photo(), index: 1, count: 3, onStep: nothing, thumbs: [photo(90, 90), photo(90, 90), photo(90, 90)], onClose: nothing }) } },
  },
  {
    id: 'held-vote', name: 'Five seconds to undo a vote', of: 'components/governance/HeldVoteBar.svelte', load: () => import('#lib/components/governance/HeldVoteBar.svelte'), popup: false,
    states: {
      waiting: { props: { waiting: { proposal: 'v1', choice: 'Yes' }, failed: [], onUndo: nothing, onRetry: nothing, onDismiss: nothing } },
      failed: { props: { waiting: null, failed: [{ vote: { proposal: 'v1' }, why: 'The network didn’t answer.' }], onUndo: nothing, onRetry: nothing, onDismiss: nothing } },
    },
  },
];
