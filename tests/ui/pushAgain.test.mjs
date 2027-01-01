// "Show calls on the lock screen" stayed Off after it was allowed on Android's own page, until the app
// was restarted (a real phone, 1 Jan 2027): the page comes into view again without getting the focus.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fake } from './load.mjs';

const phone = (globalThis.phoneSays = { allowed: true, mode: '', unifiedPush: false, fullScreen: false });
globalThis.localStorage = { getItem: () => null, setItem: () => undefined };
globalThis.window = new EventTarget();
globalThis.document = Object.assign(new EventTarget(), { hidden: false });
fake('#lib/stores/notifications.svelte.ts', 'export const notificationsOff = { categories: [] };');
const unused = [
  'osNotificationsAllowed',
  'osNotify',
  'pushIsOn',
  'pushSupported',
  'saveNoticeChoices',
  'turnPushOff',
  'turnPushOn',
  'updatePushChoices',
  'askFullScreenCalls',
  'askPhoneNotifications',
  'usePhonePush',
];
fake('#lib/holo/index.ts', `
  export const phonePush = () => globalThis.phoneSays;
  export const inNativeApp = () => true;
  ${unused.map((n) => `export const ${n} = () => undefined;`).join('\n  ')}`);
fake('#lib/i18n/index.ts', 'export const t = (text) => text;');
const { push, watchPush } = await import('#lib/stores/push.svelte.ts');

test('back from the phone’s settings, the row knows', () => {
  const stop = watchPush();
  assert.equal(push.callsHidden, true);
  phone.fullScreen = true;
  document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(push.callsHidden, false);
  stop();
  phone.fullScreen = false;
  document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(push.callsHidden, false, 'not after leaving Settings');
});
