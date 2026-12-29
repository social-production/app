/**
 * Where someone signed out was when they pressed something that needs an account (ADR 0204), so
 * signing in brings them back there: the page, its open tabs, the sheets open over it, and how
 * far down they were. Signing in makes the page anew, so what was open is opened again the way
 * it was the first time: by pressing the same button.
 */
import { scrolled } from './pageScroll.ts';

const KEY = 'sp-sign-in-place';
/** Longer than this, and it is another visit. */
const FRESH_MS = 60 * 60 * 1000;
/** How long the page may take to show a button again. */
const WAIT_MS = 15_000;
/** A sheet that opens this soon after a press was opened by it. */
const OPENS_MS = 1500;
/** The only things ever pressed for someone: a tab, the map's button, and a button marked with
 * `data-opens="<what>"`, which only ever opens a sheet (tests/signInPlace.test.mjs lists them all).
 * Never a button that votes, joins, sends, borrows or deletes, whatever changed on the page. */
const TABS = '[role="tab"], .panel-toggle-map';
const OPEN_TABS = '[role="tab"][aria-selected="true"], .panel-toggle-map[aria-expanded="true"]';

/** A tab, by its words and the name of the row of tabs it is in. */
interface Tab {
  words: string;
  list: string;
}
interface Place {
  url: string;
  tabs: Tab[];
  sheets: string[];
  y: number;
  at: number;
}

// Counts on a tab change while someone signs up.
const plain = (text: string | null | undefined): string =>
  (text ?? '').replace(/[\d\s]+/g, ' ').trim();
const tabOf = (el: Element): Tab => ({
  words: plain(el.getAttribute('aria-label') ?? el.textContent),
  list: el.closest('[role="tablist"]')?.getAttribute('aria-label') ?? '',
});

/** The tab meant, or nothing when more than one could be. */
function findTab({ words, list }: Tab): HTMLElement | null {
  const same = [...document.querySelectorAll<HTMLElement>(TABS)].filter((el) => {
    const tab = tabOf(el);
    return tab.words === words && tab.list === list;
  });
  return same.length === 1 ? (same[0] ?? null) : null;
}

const findOpener = (what: string): HTMLElement | null =>
  document.querySelector<HTMLElement>(`button[data-opens="${CSS.escape(what)}"]`);

let pressed: { what: string; at: number } | null = null;
const sheets: { what: string }[] = [];

/** Every press, before it does anything. */
export function notePress(event: Event): void {
  const el = event.target instanceof Element ? event.target.closest('button, a') : null;
  const what = el?.getAttribute('data-opens');
  pressed = what ? { what, at: Date.now() } : null;
}

/** A sheet opened; call what it returns when it closes. */
export function noteSheet(): () => void {
  if (!pressed || Date.now() - pressed.at > OPENS_MS) return () => undefined;
  const sheet = { what: pressed.what };
  pressed = null;
  sheets.push(sheet);
  return () => {
    const at = sheets.indexOf(sheet);
    if (at >= 0) sheets.splice(at, 1);
  };
}

/** Keeps where they are now. `url`: the page they were on their way to, if it was one. */
export function keepPlace(url?: string): string {
  const here = location.pathname + location.search + location.hash;
  const place: Place = {
    url: url ?? here,
    tabs: url ? [] : [...document.querySelectorAll(OPEN_TABS)].map(tabOf),
    sheets: url ? [] : sheets.map((s) => s.what),
    y: url ? 0 : scrolled(),
    at: Date.now(),
  };
  try {
    sessionStorage.setItem(KEY, JSON.stringify(place));
  } catch {
    // No storage: the address alone brings them back to the page.
  }
  return place.url;
}

function read(): Place | null {
  try {
    const place = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Place | null;
    return place && Date.now() - place.at < FRESH_MS ? place : null;
  } catch {
    return null;
  }
}

/** The page to go back to, while one is kept. */
export const keptUrl = (): string | null => read()?.url ?? null;

export function forgetPlace(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Nothing was kept.
  }
}

const wait = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

/** On the page again, signed in: opens what was open. It stops as soon as they press anything. */
export async function returnToPlace(): Promise<void> {
  const place = read();
  forgetPlace();
  if (!place) return;
  let moved = false;
  const stop = (e: Event): void => void (moved ||= e.isTrusted);
  const events = ['pointerdown', 'keydown', 'wheel'] as const;
  for (const name of events) addEventListener(name, stop, { capture: true, passive: true });
  const press = async (find: () => HTMLElement | null): Promise<void> => {
    for (let waited = 0; waited < WAIT_MS && !moved; waited += 150) {
      const el = find();
      if (el) return el.matches(OPEN_TABS) ? undefined : el.click();
      await wait(150);
    }
  };
  for (const tab of place.tabs) await press(() => findTab(tab));
  // How far down, once the page is long enough to go there.
  for (let waited = 0; place.y > 0 && waited < WAIT_MS && !moved; waited += 150) {
    window.scrollTo({ top: place.y });
    document.querySelector('.main-content')?.scrollTo({ top: place.y });
    if (scrolled() >= place.y - 2) break;
    await wait(150);
  }
  for (const what of place.sheets) await press(() => findOpener(what));
  for (const name of events) removeEventListener(name, stop, { capture: true });
}
