// The gallery's page: `window.show(sheet, state)` puts one sheet on the screen, in one of its states;
// `window.show(sheet, state, '/onboarding')` as if that page were open.
import '../../ui/src/app.css';
// The whole shell, for its styles in the order the app loads them.
import '#lib/features/shell/AppShell.svelte';
import { mount, tick, unmount } from 'svelte';

import { t } from '#lib/i18n/index.ts';
import { viewer } from '#lib/stores/viewer.svelte.ts';

import { sheets } from './cases/index.mjs';
import { setWrites } from './fakes.mjs';
import { page } from './kit/state.mjs';
import { deleting, fillCommons } from './sample.mjs';

const stage = document.getElementById('stage');
let shown = null;

const pause = (ms) => new Promise((done) => setTimeout(done, ms));

window.sheets = sheets.map(({ id, name, of, popup = true, root, bar, states }) => ({
  id, name, of, popup, root, bar,
  states: Object.entries(states).map(([state, { ends = false }]) => ({ state, ends })),
}));
// The words the rules look for, in the language on the screen.
window.words = { back: t('Back'), cancel: t('Cancel'), close: t('Close'), photo: t('Close photo'), go: 'Continue' };

window.show = async (id, state, at) => {
  if (shown) await unmount(shown);
  shown = null;
  for (const left of document.querySelectorAll('body > :not(#stage, script)')) left.remove();
  document.body.removeAttribute('style');
  localStorage.clear();
  scrollTo(0, 0);
  viewer.name = 'maria';
  const sheet = sheets.find((s) => s.id === id);
  const { props = {}, act, writes = 'wait', before, url = '/' } = sheet.states[state];
  setWrites(writes);
  fillCommons(false);
  Object.assign(deleting, { unsent: 0, request: false });
  page.url = new URL(at ?? url, location.origin);
  await before?.();
  stage.className = sheet.within ?? 'shell';
  const { default: Component } = await sheet.load();
  const given = typeof props === 'function' ? props() : props;
  // A sheet's own state object goes in whole, so it stays live.
  const all = sheet.props ? { ...sheet.props(), ...given } : given;
  // A page that isn't a popup sits in the app's own wrappers.
  let target = stage;
  stage.replaceChildren();
  for (const name of sheet.wrap ?? []) {
    const box = document.createElement('div');
    box.className = name;
    target.append(box);
    target = box;
  }
  shown = mount(Component, { target, props: all });
  await tick();
  await pause(10);
  await act?.();
  await tick();
  await pause(20);
};
window.ready = true;
