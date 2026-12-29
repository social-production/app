import '#lib/components/styles/profile.css';
import { click, did, next, nothing, photo, type } from '../tools.mjs';
import * as s from '../sample.mjs';
import { micAsk } from '#lib/features/calls/micPrimer.svelte.ts';
import { connection } from '#lib/stores/connection.svelte.ts';
import { push } from '#lib/stores/push.svelte.ts';

const editor = (more) => () => {
  const e = $state({ cover: null, saving: false, error: undefined, open: true, run: async () => false, save: nothing, ...more });
  return { editor: e, person: s.person('maria') };
};
const trust = (more) => ({ trust: { open: false, confirming: false, vouchers: [s.person('sam')], markers: [], setMark: nothing, ...more }, person: s.person('tom') });
const group = (more) => ({
  open: true, title: 'Kitchen crew', me: 'maria', manager: 'maria', managers: ['maria'], picture: null,
  members: [{ agent: 'maria', name: 'maria' }, ...s.contacts.slice(0, 2)], search: s.findPeople,
  onRename: () => new Promise(nothing), onAdd: async () => {}, onRemove: did('removeMember'), onManager: async () => {}, onPicture: async () => {},
  crop: async () => null, onLeave: did('leave'), onClose: nothing, ...more,
});
const people = async () => s.contacts;
const message = (more) => ({ group: false, people, onBack: nothing, onPerson: nothing, onGroup: nothing, onCreate: () => new Promise(nothing), ...more });
const menus = {
  menu: null, publicChats: { chats: [s.publicChat], setPrefs: did('setPublicPrefs') }, onClose: nothing, onInfo: nothing, onGone: nothing, onError: nothing,
  inbox: {
    me: 'maria', leave: did('leave'), setPrefs: did('setPrefs'), erase: did('erase'), title: () => 'sam',
    all: ['group', 'direct'].map((kind) => ({ id: kind[0] + '1', kind, members: ['maria', 'sam'], manager: 'maria', pinned: false, muted: false })),
  },
};
const review = { status: 'open', isAppeal: false, botVotes: 3, realVotes: 6, votesRequired: 12, closesAt: s.micros(4e8), myVote: null, reReviewFrom: null, markers: ['sam'], myCooldownUntil: null };
const at = { list: 'personal', id: 'g1', x: 20, y: 60, header: false };
const sections = [{ title: 'Members', emptyCopy: '', people: ['sam', 'leila'].map(s.person), action: () => ({ label: 'Remove', danger: true, run: nothing }) }];
const signedIn = () => {
  connection.current = { status: 'connected', node: 'x', agent: 'maria' };
};
const pick = async () => (await click('.person-row', 0), await click('.person-row', 1));
const leaving = (step, more) => ({ leaving: { step, unsaved: { account: 1, private: 0 }, closing: false, warn: nothing, stay: nothing, leaveUnsaved: async () => {}, ...more } });
const report = (more) => ({ open: true, name: 'tom', blocked: false, noMark: '', onPosts: nothing, onBlock: nothing, onMark: nothing, onClose: nothing, ...more });
const deleting = (step, more) => ({ step, done: 12, total: 31, error: '', onAgain: nothing, onCloseAnyway: nothing, ...more });
const copy = { title: 'Save a copy of this chat', read: async () => s.copyReady, make: () => new Promise(nothing), keep: async () => 'chats.html', explain: (e) => e.message, onClose: nothing };

export default [
  {
    id: 'edit-profile', name: 'Edit profile', of: 'features/people/EditProfileSheet.svelte', load: () => import('#lib/features/people/EditProfileSheet.svelte'),
    states: {
      edit: { props: editor() }, 'with a cover': { props: editor({ cover: photo(), removeCover: did('removeCover') }) }, 'asks: remove the cover': { props: editor({ cover: photo(), removeCover: did('removeCover') }), ends: true, act: () => click('.edit-cover-remove') },
      saving: { props: editor({ saving: true }) }, failed: { props: editor({ error: 'The network didn’t answer.' }) } },
  },
  {
    id: 'block', name: 'Block someone', of: 'features/people/BlockSheet.svelte', load: () => import('#lib/features/people/BlockSheet.svelte'),
    states: {
      asks: { props: { open: true, name: 'tom', busy: false, onBlock: nothing, onClose: nothing }, ends: true },
      busy: { props: { open: true, name: 'tom', busy: true, onBlock: nothing, onClose: nothing }, ends: true },
    },
  },
  {
    id: 'report-person', name: 'Report someone', of: 'features/people/ReportPersonSheet.svelte', load: () => import('#lib/features/people/ReportPersonSheet.svelte'),
    states: {
      choose: { props: report(), ends: true },
      'blocked, can’t mark': { props: report({ blocked: true, noMark: 'Opens once two full members vouch for you.' }), ends: true },
    },
  },
  {
    id: 'trust', name: 'Trust, and marking a bot', of: 'features/people/TrustSheets.svelte', load: () => import('#lib/features/people/TrustSheets.svelte'),
    states: { who: { props: trust({ open: true }) }, 'asks: mark as bot': { props: trust({ confirming: true }) } },
  },
  {
    id: 'bot-review', name: 'Bot review', of: 'features/people/BotReviewCard.svelte', load: () => import('#lib/features/people/BotReviewCard.svelte'), popup: false, wrap: ['profile-page', 'page'],
    states: { open: { props: { review, own: false, canVote: true, pending: false, onVote: nothing, onReReview: nothing } } },
  },
  {
    id: 'people', name: 'A list of people', of: 'components/overlay/PeopleSheet.svelte', load: () => import('#lib/components/overlay/PeopleSheet.svelte'),
    states: { list: { props: { open: true, title: 'Members', sections, onClose: nothing }, ends: true } },
  },
  {
    id: 'group-info', name: 'Edit group, group info', of: 'components/messages/GroupInfoSheet.svelte', load: () => import('#lib/components/messages/GroupInfoSheet.svelte'),
    states: {
      manager: { props: group() },
      renamed: { props: group(), act: () => type('.group-name-field input', 'Thursday crew') },
      member: { props: group({ manager: 'sam', managers: ['sam'] }), ends: true },
      'member menu': { props: group(), ends: true, act: () => click('[aria-haspopup=menu]', 0) },
      leaving: { props: group(), ends: true, act: () => click('.group-leave') },
      'asks: remove someone': { props: group(), ends: true, act: async () => (await click('[aria-haspopup=menu]', 0), await click('.group-menu .danger')) },
      'asks: unsaved': { props: group(), act: async () => (await type('.group-name-field input', 'Thursday crew'), await click('.group-x')) },
    },
  },
  {
    id: 'new-message', name: 'New message', of: 'features/messages/NewMessagePage.svelte', load: () => import('#lib/features/messages/NewMessagePage.svelte'), popup: false, wrap: ['messages-page'],
    states: { people: { props: message() } },
  },
  {
    id: 'new-group', name: 'New group', of: 'features/messages/NewMessagePage.svelte, NewGroupName.svelte', load: () => import('#lib/features/messages/NewMessagePage.svelte'), root: '.new-message', wrap: ['messages-page'],
    states: {
      nobody: { props: message({ group: true }) },
      picked: { props: message({ group: true }), act: pick },
      name: { props: message({ group: true }), act: async () => (await pick(), await next()) },
      busy: { props: message({ group: true }), act: async () => (await pick(), await next(), await type('.group-name input', 'Crew'), await next()) },
    },
  },
  {
    id: 'chat-menu', name: 'A chat’s menu, deleting a chat, leaving a group', of: 'features/messages/ChatMenus.svelte, components/messages/DeleteChatDialog.svelte, components/messages/LeaveGroupDialog.svelte', load: () => import('#lib/features/messages/ChatMenus.svelte'), popup: false, wrap: ['messages-page'],
    states: {
      menu: { props: { ...menus, menu: at }, ends: true },
      'asks: leave': { props: { ...menus, menu: at }, ends: true, act: () => click('.chat-row-menu [role=menuitem]') },
      'one person’s': { props: { ...menus, menu: { ...at, id: 'd1' } }, ends: true },
      'asks: hide': { props: { ...menus, menu: { ...at, id: 'd1' } }, ends: true, act: () => click('.chat-row-menu [role=menuitem]', -2) },
      'asks: delete': { props: { ...menus, menu: { ...at, id: 'd1' } }, ends: true, act: () => click('.chat-row-menu [role=menuitem]') },
      'asks: delete, unsent': { before: () => (s.deleting.unsent = 2), props: { ...menus, menu: { ...at, id: 'd1' } }, ends: true, act: () => click('.chat-row-menu [role=menuitem]') },
      'asks: delete, open request': { before: () => (s.deleting.request = true), props: { ...menus, menu: { ...at, id: 'd1' } }, ends: true, act: () => click('.chat-row-menu [role=menuitem]') },
      'a project’s': { props: { ...menus, menu: { ...at, list: 'public', id: 's1' } }, ends: true },
    },
  },
  {
    id: 'public-chat', name: 'A project’s chat in Messages', of: 'features/messages/PublicChatView.svelte', load: () => import('#lib/features/messages/PublicChatView.svelte'), popup: false, bar: true, wrap: ['messages-page', 'conversation-panel'],
    states: { chat: { before: signedIn, props: { chat: s.publicChat, onBack: nothing, onRead: nothing, onPrefs: nothing, membersPage: nothing } } },
  },
  {
    id: 'save-copy', name: 'Save a copy of chats', of: 'components/messages/SaveCopySheet.svelte', load: () => import('#lib/components/messages/SaveCopySheet.svelte'),
    states: {
      choose: { props: copy },
      'with a password': { props: copy, act: () => click('.settings-scope [role=switch], .settings-scope button, .settings-scope input') },
      saving: { props: copy, act: () => click('.sheet-submit') },
      saved: { props: { ...copy, make: async () => ({ blob: null, name: 'chats.html', missing: 1 }) }, act: () => click('.sheet-submit') },
      'nothing to save': { props: { ...copy, read: async () => ({ ...s.copyReady, chats: [] }) } },
    },
  },
  {
    id: 'sign-out', name: 'Signing out before the account is saved', of: 'components/account/LeaveDialogs.svelte', load: () => import('#lib/components/account/LeaveDialogs.svelte'),
    states: {
      saving: { props: leaving('saving') },
      'account could be lost': { props: leaving('warning'), ends: true },
      'chats could be lost': { props: leaving('warning', { unsaved: { account: 0, private: 2 } }), ends: true },
    },
  },
  {
    id: 'deleting', name: 'Deleting the account', of: 'components/account/DeletingScreen.svelte', load: () => import('#lib/components/account/DeletingScreen.svelte'), root: '.deleting', popup: false,
    states: {
      posts: { props: deleting('posts'), ends: true },
      'some left': { props: deleting('left', { done: 29 }), ends: true },
      failed: { props: deleting('closing', { done: 31, error: 'The network didn’t answer.' }), ends: true },
    },
  },
  {
    id: 'passkey-offer', name: 'Offer: a passkey', of: 'features/account/PasskeyOffer.svelte', load: () => import('#lib/features/account/PasskeyOffer.svelte'),
    states: {
      offer: { before: signedIn },
      busy: { before: signedIn, act: () => click('.sheet-submit') },
      failed: { before: signedIn, writes: 'fail', act: () => click('.sheet-submit') },
    },
  },
  {
    id: 'notify-offer', name: 'Offer: notifications', of: 'features/account/NotifyOffer.svelte', load: () => import('#lib/features/account/NotifyOffer.svelte'),
    states: {
      offer: {
        // The sheet hides itself from browser tests; here it is the thing to look at.
        before: () => {
          signedIn();
          Object.defineProperty(navigator, 'webdriver', { value: false, configurable: true });
          Object.defineProperty(window, 'Notification', { value: { permission: 'default' }, configurable: true });
          localStorage.setItem('sp-passkey-offer', 'dismissed');
          push.on = false;
        },
      },
    },
  },
  {
    id: 'lock-screen-offer', name: 'Offer: calls on the lock screen', of: 'features/account/LockScreenOffer.svelte', load: () => import('#lib/features/account/LockScreenOffer.svelte'),
    states: {
      offer: {
        // Only the Android app shows it, while Android won't let calls cover the lock screen.
        before: () => {
          signedIn();
          Object.defineProperty(navigator, 'webdriver', { value: false, configurable: true });
          const state = { mode: 'fcm', allowed: true, fullScreen: false };
          Object.defineProperty(window, 'SpPush', { value: { state: () => JSON.stringify(state) }, configurable: true });
        },
      },
    },
  },
  {
    id: 'microphone', name: 'Allow the microphone', of: 'features/calls/MicPrimer.svelte', load: () => import('#lib/features/calls/MicPrimer.svelte'),
    states: {
      asks: { before: () => Object.assign(micAsk, { open: true, blocked: false }) },
      blocked: { before: () => Object.assign(micAsk, { open: true, blocked: true }) },
    },
  },
];
