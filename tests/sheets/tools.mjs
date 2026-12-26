// What a case does on its sheet to reach a state. By place on the screen, never by words, so the
// same steps work in every language.
import { tick } from 'svelte';

const pause = (ms) => new Promise((done) => setTimeout(done, ms));
const LAYERS = '.overlay-root, .wizard-backdrop, .confirm-root, .report-ui, [role=dialog]';

async function find(selector, at = -1) {
  for (let i = 0; i < 40; i++) {
    const all = [...document.querySelectorAll(selector)].filter((el) => el.checkVisibility());
    const el = all.at(at);
    if (el && !el.disabled) return el;
    await pause(25);
  }
  throw new Error(`nothing to use at ${selector} (${document.querySelectorAll(LAYERS).length} layers)`);
}

/** Clicks the last visible match (or the one at `at`). */
export async function click(selector, at) {
  (await find(selector, at)).click();
  await tick();
  await pause(8);
}
export const next = () => click('.step-next');
export async function type(selector, value, at) {
  const el = await find(selector, at);
  el.focus();
  el.value = value;
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  await tick();
  await pause(4);
}
export { pause };
/** A picture to crop or show. */
export function photo(w = 900, h = 600) {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const c = canvas.getContext('2d');
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#9cc7e0');
  sky.addColorStop(1, '#f2e6c9');
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#5b8a55';
  c.fillRect(0, h * 0.65, w, h * 0.35);
  c.fillStyle = '#b5562f';
  c.fillRect(w * 0.35, h * 0.4, w * 0.3, h * 0.3);
  return canvas.toDataURL('image/png');
}
export const nothing = () => {};
/** Fills what this step of a create flow needs, then goes on, `steps` times. */
export async function through(steps) {
  for (let i = 0; i < steps; i++) {
    for (const field of document.querySelectorAll('.overlay-body :is([aria-required=true], [type=date], [type=time])')) {
      if (!field.checkVisibility() || field.value.trim()) continue;
      field.value = { date: '2027-01-16', time: '10:00' }[field.type] ?? 'neighbourhood-garden';
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.dispatchEvent(new Event('change', { bubbles: true }));
    }
    if (document.querySelector('.tag-step')) await click('.tag-result', 0);
    if (document.querySelector('.invite-list') && !document.querySelector('.invite-row')) {
      await type('.invite-list input', 'leila', 0);
      await click('.invite-list [role=option], .invite-list .suggestion-list button', 0);
    }
    await tick();
    await next();
    // A place can't be searched here: say it is online.
    if (document.querySelector('.missing-note') && document.querySelector('.overlay-body [role=radio]')) {
      await click('.overlay-body [role=radio]');
      await next();
    }
  }
}
/** A form with something typed, being closed: "Leave without finishing?" */
export async function leaveTyped(field, exit) {
  await type(field, 'Half a thought', 0);
  await click(exit);
}
/** A write a case passes in: noted in `window.calls`, and done at once. */
export const did = (name) => async (...args) => void globalThis.calls?.push([name, ...args]);
