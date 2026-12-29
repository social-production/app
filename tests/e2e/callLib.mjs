// What the call tests share (calls.mjs, calls-missed.mjs): the call screen, the chat's call
// lines, and two people who already have a direct chat.
import { readFileSync } from 'node:fs';

import { BASE, device, log, messageFromProfile, phraseSignIn, signUp } from './lib.mjs';

export const phone = { width: 390, height: 844 };

export const screen = (page) => page.locator('.call-screen');
export const status = (page) => page.locator('.call-screen .call-status');
export const line = (page, text) => page.locator('.chat-panel .call-line', { hasText: text });
export const row = (page, name) => page.locator('.conversation-row', { hasText: name }).first();
export const press = (page, name) => page.getByRole('button', { name, exact: true }).click();

export async function statusIs(page, pattern, timeout = 60_000) {
  await page.locator('.call-screen .call-status', { hasText: pattern }).waitFor({ timeout });
}

/** The call screen closes by itself a moment after a call. */
export const screenGone = (page) => screen(page).waitFor({ state: 'detached', timeout: 15_000 });

/** This account's key, from Settings. */
export async function accountKey(page) {
  await page.goto(`${BASE}/settings`);
  const key = page.locator('#settings-account .key');
  await key.waitFor({ timeout: 60_000 });
  return (await key.innerText()).trim();
}

/** `a` writes to `b` first; returns the chat's address once `b`'s list shows it. */
export async function startChat(a, aName, b, bName, bKey, body) {
  await a.goto(`${BASE}/profile/${bKey}`);
  await messageFromProfile(a, bName, body);
  const url = a.url();
  // b's node learns of the chat through the inbox; wait until the list shows it.
  for (let i = 0; i < 20 && !(await row(b, aName).count()); i++) {
    await b.goto(`${BASE}/messages`);
    await b.waitForTimeout(5000);
  }
  await row(b, aName).waitFor({ timeout: 10_000 });
  await b.goto(`${BASE}/`);
  log(`${aName} has a chat with ${bName}`);
  return url;
}

/** In the page: a chat's random part loses its + and / (holo/cells.ts), so ids differ in length.
 * Drawing again until there are none makes them equally long, for swapping one for another. */
export function evenChatIds() {
  const draw = crypto.getRandomValues.bind(crypto);
  crypto.getRandomValues = (bytes) => {
    do draw(bytes);
    while (bytes.length === 24 && /[+/]/.test(btoa(String.fromCharCode(...bytes))));
    return bytes;
  };
}

/** Signs `page` up and returns its key and its 24 words. */
export async function newPerson(page, name) {
  const words = await signUp(page, name);
  return { key: await accountKey(page), words };
}

/** The dev founders vote the local seed in as a push relay. On the launch network it counts as
 * approved from the start, because its key founded that network; a local one has another key. */
export async function approveRelay() {
  const founders = JSON.parse(readFileSync(new URL('./fixtures/dev-founders.json', import.meta.url)));
  for (const { phrase } of founders) {
    const page = await device({ viewport: phone });
    await phraseSignIn(page, phrase.split(' '));
    await page.goto(`${BASE}/network`);
    const support = page.locator('#push-relays').getByRole('button', { name: 'Support' });
    await support.waitFor({ timeout: 60_000 });
    // Pressing it again would take the support back: an earlier test on this seed may have pressed it.
    if ((await support.getAttribute('aria-pressed')) !== 'true') await support.click();
    await page.locator('#push-relays [aria-pressed="true"]', { hasText: 'Support' }).waitFor({ timeout: 60_000 });
    if (phrase === founders.at(-1).phrase)
      await page.locator('#push-relays .hb-standing', { hasText: 'Approved' }).waitFor({ timeout: 60_000 });
    await page.context().close();
  }
}
