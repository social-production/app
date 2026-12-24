// Driving the real Tauri app through tauri-driver (W3C WebDriver on :4444). `smoke.mjs` has the
// same helpers of its own.
import { resolve } from 'node:path';

const DRIVER = process.env.WEBDRIVER_URL ?? 'http://127.0.0.1:4444';
export const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

async function wd(method, path, body) {
  const response = await fetch(`${DRIVER}${path}`, {
    method,
    headers: { 'content-type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`${method} ${path}: ${JSON.stringify(json.value ?? json)}`);
  return json.value;
}

/** Start `app` and drive its window. */
export async function start(app) {
  const session = await wd('POST', '/session', {
    capabilities: { alwaysMatch: { 'tauri:options': { application: resolve(app) } } },
  });
  const S = `/session/${session.sessionId}`;
  /** Run `body` (a function's source taking `arguments`) in the page; returns its value. */
  const js = (body, ...args) => wd('POST', `${S}/execute/sync`, { script: body, args });
  /** Wait until `check` (page JS returning a truthy value) holds. */
  async function until(what, check, timeout = 60_000, ...args) {
    const end = Date.now() + timeout;
    for (;;) {
      const value = await js(check, ...args).catch(() => undefined);
      if (value) return value;
      if (Date.now() > end) {
        const text = await js('return document.body?.innerText.slice(0, 2000)').catch(() => '?');
        throw new Error(`timed out waiting for ${what}. Page:\n${text}`);
      }
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  const click = (label, selector = 'button, a, [role=tab], [role=menuitem]') =>
    until(
      `the "${label}" button`,
      `const [label, selector] = arguments;
       const b = [...document.querySelectorAll(selector)].find(
         (b) => b.innerText.trim() === label && b.getClientRects().length > 0 && !b.disabled);
       if (b) b.click();
       return !!b;`,
      60_000,
      label,
      selector,
    );
  /** Type into the field labelled `label`, by its visible label or `aria-label`. */
  const fill = (label, text) =>
    until(
      `the "${label}" field`,
      `const [label, text] = arguments;
       const l = [...document.querySelectorAll('label')].find(
         (l) => l.querySelector('.field-label')?.innerText.trim() === label);
       const input = l?.querySelector('input, textarea')
         ?? document.querySelector('[aria-label="' + label + '"]');
       if (!input) return false;
       input.value = text;
       input.dispatchEvent(new Event('input', { bubbles: true }));
       return true;`,
      60_000,
      label,
      text,
    );
  return {
    js,
    until,
    click,
    fill,
    shows: (text, timeout = 60_000) =>
      until(`"${text}"`, 'return document.body.innerText.includes(arguments[0])', timeout, text),
    signedIn: (state, timeout = 180_000) =>
      until(
        `signed-in=${state}`,
        `return document.querySelector('.shell[data-signed-in="${state}"]')`,
        timeout,
      ),
    async goto(path) {
      const origin = await js('return location.origin');
      await wd('POST', `${S}/url`, { url: `${origin}${path}` });
    },
    close: () => wd('DELETE', S),
  };
}
