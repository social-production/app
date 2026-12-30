import '#lib/components/styles/settings.css';
import '#lib/components/styles/onboarding.css';
import '#lib/components/styles/ux/helping.css';
import '#lib/components/styles/ux/linkdevice.css';
import { click, next, nothing, pause, type } from '../tools.mjs';
import * as s from '../sample.mjs';
import { newPhrase } from '#lib/services/account.ts';

const words = () => newPhrase().join(' ');
const row = (at) => ({ act: () => click('.setting-row, .card button', at) });
const settings = { wrap: ['settings-page settings-scope'] };
const more = (viewer) => ({
  open: true, viewer, signInHref: '/onboarding', settingsHref: '/settings', aboutHref: '/about', networkHref: '/network', isActive: () => false,
  theme: 'light', onTheme: nothing, onClose: nothing,
});
const fab = { links: [{ href: '/create/post', label: 'Post', description: 'A short note.', icon: 'post' }, { href: '/create/project', label: 'Project', description: 'Work together.', icon: 'project' }], signInHref: '/onboarding' };
const remove = { row: s.device('d2'), others: [s.device('d3', { name: 'Tablet', via: ['d2'] })], onClose: nothing, onDone: nothing };
const reach = (answer) => async () => {
  s.reach.answer = answer;
  await next();
  await type('.help-field input', '203.0.113.7', 0);
  await next();
};
const point = (on) => ({ help: s.help(on), onClose: nothing });
const pass = (state) => ({ relay: state, onClose: nothing, onChanged: nothing });
const helpTab = (relay, calls) => () => {
  Object.assign(s.helping, { relay: { possible: true, keys: false, standing: null, ...relay }, calls });
  return { onStorage: nothing };
};
const phrase = async () => {
  await type('[data-step=name] input', 'maria');
  await next();
};
const confirmWords = async () => {
  await phrase();
  const shown = [...document.querySelectorAll('[data-step=phrase] li, [data-step=phrase] .phrase-word')].map((li) => li.textContent.replace(/[^a-z]/g, ''));
  await next();
  const labels = [...document.querySelectorAll('[data-step=confirm] label .field-label')];
  for (const [i, label] of labels.entries()) await type('[data-step=confirm] input', shown[Number(label.textContent.replace(/\D/g, '')) - 1] ?? '', i);
};
const onboarding = { popup: false, wrap: ['onboarding', 'page', 'panel'] };

export default [
  {
    id: 'account', name: 'Account settings', of: 'features/settings/AccountSettings.svelte, settings/SettingPanel.svelte', load: () => import('#lib/features/settings/AccountSettings.svelte'), props: () => ({ me: 'uhCAkSampleKeyOfMaria' }), ...settings,
    states: {
      'your key': row(0), passkey: row(1), 'sign out': row(3), 'delete account': row(4),
      'delete account, name typed': { ends: true, act: async () => (await click('.setting-row, .card button', 4), await type('.setting-field input', 'maria')) },
    },
  },
  {
    id: 'profile-settings', name: 'Profile settings', of: 'features/settings/ProfileSettings.svelte', load: () => import('#lib/features/settings/ProfileSettings.svelte'), props: () => ({ me: 'maria' }), ...settings,
    states: {
      username: { act: () => click('.card.flush button', 0) },
      'home area': { act: () => click('.card.flush button', 1) },
      'about you': { act: () => click('.card.flush button', 2) },
      'with a photo': { props: { me: 'leila' } },
      'asks: remove the photo': { props: { me: 'leila' }, ends: true, act: () => click('.avatar-remove') },
    },
  },
  {
    id: 'region', name: 'Area and distance', of: 'features/settings/RegionalSettings.svelte', load: () => import('#lib/features/settings/RegionalSettings.svelte'), props: () => ({ me: 'maria' }), ...settings,
    states: { place: { act: () => click('.card.flush button', 0) }, distance: { act: () => click('.card.flush button', 1) } },
  },
  {
    id: 'timezone', name: 'Display timezone', of: 'features/settings/TimezoneSetting.svelte', load: () => import('#lib/features/settings/TimezoneSetting.svelte'), ...settings,
    states: { list: { act: () => click('button', 0) } },
  },
  {
    id: 'choice', name: 'A setting with choices', of: 'components/settings/SettingChoice.svelte', load: () => import('#lib/components/settings/SettingChoice.svelte'), ...settings,
    states: { open: { props: { label: 'Theme', value: 'a', options: [{ value: 'a', label: 'Light' }, { value: 'b', label: 'Dark' }], onChange: nothing }, act: () => click('button', 0) } },
  },
  {
    id: 'language', name: 'Language', of: 'components/language/LanguagePicker.svelte', load: () => import('#lib/components/language/LanguagePicker.svelte'),
    states: { list: { act: () => click('button', 0) } },
  },
  {
    id: 'remove-device', name: 'Remove a device', of: 'features/settings/RemoveDevice.svelte', load: () => import('#lib/features/settings/RemoveDevice.svelte'),
    states: {
      empty: { props: remove },
      ready: { props: remove, ends: true, act: async () => type('.device-words textarea', words()) },
      failed: { props: remove, ends: true, writes: 'fail', act: async () => (await type('.device-words textarea', words()), await click('.sheet-submit')) },
    },
  },
  {
    id: 'add-device', name: 'Add a device', of: 'features/settings/link/LinkApprove.svelte', load: () => import('#lib/features/settings/link/LinkApprove.svelte'), popup: false, ...settings,
    states: { 'enter a code': { props: { me: 'maria', initial: null }, act: () => click('[role=radio]', 1) } },
  },
  {
    id: 'confirm-device', name: 'Add this device?', of: 'features/settings/link/LinkConfirm.svelte', load: () => import('#lib/features/settings/link/LinkConfirm.svelte'), popup: false, ...settings,
    states: {
      asks: { props: { code: 'fern-otter-lamp', onDone: nothing, onCancel: nothing } },
      busy: { props: { code: 'fern-otter-lamp', onDone: nothing, onCancel: nothing }, act: next },
      'wrong code': { props: { code: 'wrong', onDone: nothing, onCancel: nothing } },
      done: { props: { code: 'fern-otter-lamp', onDone: nothing, onCancel: nothing }, writes: 'done', act: next },
    },
  },
  {
    id: 'qr', name: 'My QR code, and scanning one', of: 'features/settings/qr/QrPanel.svelte', load: () => import('#lib/features/settings/qr/QrPanel.svelte'),
    states: { mine: { props: { start: 'mine', me: 'maria', name: 'maria', avatar: null, onClose: nothing } }, scan: { props: { start: 'scan', me: 'maria', name: 'maria', avatar: null, onClose: nothing } } },
  },
  {
    id: 'wake-phones', name: 'Wake people’s phones', of: 'features/network/WakePhonesSheet.svelte', load: () => import('#lib/features/network/WakePhonesSheet.svelte'), props: () => ({ onClose: nothing, onChanged: nothing }),
    states: {
      offer: { props: { accepted: false } },
      asked: { props: { accepted: false }, writes: 'done', act: async () => (await type('.help-field input', 'Kitchen PC', 0), await type('.help-field input', 'Fitzroy', 1), await click('.sheet-submit')) },
      'members said yes': { props: { accepted: true } },
      'wrong key': { props: { accepted: true }, act: async () => (await type('.help-field textarea', 'half a key'), await click('.sheet-submit')) },
    },
  },
  {
    id: 'charging-limit', name: 'How much space helping may take', of: 'features/network/LimitSheet.svelte', load: () => import('#lib/features/network/LimitSheet.svelte'),
    states: { choose: { props: { help: s.charging, onChoose: nothing, onClose: nothing } } },
  },
  {
    id: 'meeting-point', name: 'Be a meeting point', of: 'features/network/MeetingPointSheet.svelte', load: () => import('#lib/features/network/MeetingPointSheet.svelte'),
    states: {
      about: { props: point(false) },
      address: { props: point(false), act: next },
      testing: { props: point(false), act: reach('yes') },
      reached: { props: point(false), writes: 'done', act: reach('yes') },
      'not reached': { props: point(false), writes: 'done', act: reach('no') },
      'nobody to test it': { props: point(false), writes: 'done', act: reach('no_tester') },
      'already on': { props: point(true) },
    },
  },
  {
    id: 'pass-calls', name: 'Pass calls on', of: 'features/network/PassCallsSheet.svelte, network/ReachResult.svelte', load: () => import('#lib/features/network/PassCallsSheet.svelte'),
    states: {
      about: { props: pass(s.passing(false)) },
      address: { props: pass(s.passing(false)), act: next },
      reached: { props: pass(s.passing(false)), writes: 'done', act: reach('yes') },
      'not reached': { props: pass(s.passing(false)), writes: 'done', act: reach('no') },
      'nobody to test it': { props: pass(s.passing(false)), writes: 'done', act: reach('no_tester') },
      'already on': { props: pass(s.passing(true)) },
      'on, but not working': { props: pass(s.passing(true, false, 'could not open port 3478')) },
    },
  },
  {
    id: 'help-tab', name: 'Ways to help the network', of: 'features/network/HelpTab.svelte', load: () => import('#lib/features/network/HelpTab.svelte'), popup: false, wrap: ['settings-page settings-scope'],
    states: {
      off: { props: helpTab({}, s.passing(false)) },
      voting: { props: helpTab({ standing: 'pending' }, s.passing(false)) },
      'members said yes': { props: helpTab({ standing: 'approved' }, s.passing(false)) },
      on: { props: helpTab({ standing: 'approved', keys: true }, s.passing(true)) },
      'not working': { props: helpTab({ standing: 'approved' }, s.passing(true, false, 'could not open port 3478')) },
    },
  },
  {
    id: 'relays', name: 'Relays', of: 'features/network/PushRelays.svelte', load: () => import('#lib/features/network/PushRelays.svelte'), popup: false, wrap: ['settings-page settings-scope'],
    states: { list: {} },
  },
  {
    id: 'app-update', name: 'A new version is ready', of: 'features/network/UpdateOffer.svelte', load: () => import('#lib/features/network/UpdateOffer.svelte'),
    states: { offer: { act: () => pause(50) }, busy: { act: () => click('.sheet-submit, .update-card .go') } },
  },
  {
    id: 'sign-up', name: 'Signing up', of: 'features/account/SignupFlow.svelte', load: () => import('#lib/features/account/SignupFlow.svelte'), ...onboarding,
    states: {
      username: {},
      'your words': { act: phrase },
      'check the words': { act: confirmWords },
      agreement: { act: async () => (await confirmWords(), await next()) },
      working: { act: async () => (await confirmWords(), await next(), await click('.agree-box input', 0), await click('.agree-box input', 1), await next()) },
    },
  },
  {
    id: 'log-in', name: 'Logging in with your words', of: 'features/account/PhraseSignIn.svelte', load: () => import('#lib/features/account/PhraseSignIn.svelte'), ...onboarding,
    states: { empty: {}, failed: { writes: 'fail', act: async () => (await type('textarea', words()), await click('.agree-box input', 0), await click('.agree-box input', 1), await next()) } },
  },
  {
    id: 'log-in-wait', name: 'Waiting while logging in', of: 'features/account/ProgressSteps.svelte', load: () => import('#lib/features/account/ProgressSteps.svelte'), ...onboarding,
    states: { 'can be cancelled': { props: { current: 'connecting', onCancel: nothing } } },
  },
  {
    id: 'sign-in-prompt', name: 'Sign in to take part', of: 'components/account/SignInPrompt.svelte', load: () => import('#lib/components/account/SignInPrompt.svelte'),
    states: { open: { props: { open: true, onChoose: nothing, onClose: nothing } } },
  },
  {
    id: 'sign-in-to-create', name: 'Sign in to create', of: 'components/shell/SignInToCreate.svelte', load: () => import('#lib/components/shell/SignInToCreate.svelte'),
    states: { open: { props: { open: true, signInHref: '/onboarding', onClose: nothing } } },
  },
  {
    id: 'more', name: 'The More menu', of: 'components/shell/MobileMoreSheet.svelte', load: () => import('#lib/components/shell/MobileMoreSheet.svelte'), popup: false,
    states: { 'signed in': { props: more({ name: 'maria', avatar: null, href: '/profile' }) }, 'signed out': { props: more(null) } },
  },
  {
    id: 'create-menu', name: 'The + menu', of: 'components/shell/CreateFab.svelte', load: () => import('#lib/components/shell/CreateFab.svelte'), popup: false,
    states: { open: { props: { ...fab, signedIn: true, open: true } } },
  },
];
