/**
 * Where someone signed out was when they pressed something that needs an account (ADR 0204), so
 * signing in brings them back there: the page, its open tabs, the sheets open over it, and how
 * far down they were. Signing in makes the page anew, so what was open is opened again the way
 * it was the first time: by pressing the same button. One way for every page and sheet.
 */
import { scrolled } from './pageScroll.ts';

const KEY = 'sp-sign-in-place';
/** Longer than this, and it is another visit. */
const FRESH_MS = 60 * 60 * 1000;
/** How long the page may take to show a button again. */
const WAIT_MS = 15_000;
/** A sheet that opens this soon after a press was opened by it. */
const OPENS_MS = 1500;
/** What says "this part is open": a tab, and the map panel's button. */
const OPEN_PARTS = '[role="tab"][aria-selected="true"], .panel-toggle-map[aria-expanded="true"]';

/** A button, by what a person would call it: its words, and those of the row it is in. */
interface Mark {
  words: string;
  row: string;
}
interface Place {
  url: string;
  parts: Mark[];
  sheets: Mark[];
  y: number;
  at: number;
}

const BUTTONS = 'button, a, [role="tab"]';
// Times and counts change while someone signs up.
const plain = (text: string | null | undefined): string =>
  (text ?? '').replace(/[\d\s]+/g, ' ').trim().slice(0, 120);
const wordsOf = (el: Element): string => plain(el.getAttribute('aria-label') ?? el.textContent);
const rowOf = (el: Element): string =>
  plain(el.closest('li, article, [class*="card"], [class*="row"]')?.textContent);
const markOf = (el: Element): Mark => ({ words: wordsOf(el), row: rowOf(el) });

/** The button a mark means, or nothing when there is any doubt: no wrong thing gets pressed. */
function find(mark: Mark): HTMLElement | null {
  const same = [...document.querySelectorAll<HTMLElement>(BUTTONS)].filter(
    (el) => wordsOf(el) === mark.words,
  );
  const inRow = same.filter((el) => rowOf(el) === mark.row);
  if (inRow.length > 0) return inRow[0] ?? null;
  return same.length === 1 ? (same[0] ?? null) : null;
}

let pressed: { mark: Mark; at: number } | null = null;
const sheets: { mark: Mark }[] = [];

/** Every press, before it does anything. */
export function notePress(event: Event): void {
  const el = event.target instanceof Element ? event.target.closest(BUTTONS) : null;
  if (el) pressed = { mark: markOf(el), at: Date.now() };
}

/** The press asked to sign in: nothing it opens is opened again, and nothing is done for them. */
export const forgetPress = (): void => void (pressed = null);

/** A sheet opened; call what it returns when it closes. */
export function noteSheet(): () => void {
  if (!pressed || Date.now() - pressed.at > OPENS_MS) return () => undefined;
  const sheet = { mark: pressed.mark };
  sheets.push(sheet);
  return () => void sheets.splice(sheets.indexOf(sheet) >>> 0, 1);
}

/** Keeps where they are now. `url`: the page they were on their way to, if it was one. */
export function keepPlace(url?: string): string {
  const here = location.pathname + location.search + location.hash;
  const place: Place = {
    url: url ?? here,
    parts: url ? [] : [...document.querySelectorAll(OPEN_PARTS)].map(markOf),
    sheets: url ? [] : sheets.map((s) => s.mark),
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
  const press = async (mark: Mark, open: boolean): Promise<void> => {
    for (let waited = 0; waited < WAIT_MS && !moved; waited += 150) {
      const el = find(mark);
      if (el && open && el.matches(OPEN_PARTS)) return;
      if (el) return el.click();
      await wait(150);
    }
  };
  for (const mark of place.parts) await press(mark, true);
  // How far down, once the page is long enough to go there.
  for (let waited = 0; place.y > 0 && waited < WAIT_MS && !moved; waited += 150) {
    window.scrollTo({ top: place.y });
    document.querySelector('.main-content')?.scrollTo({ top: place.y });
    if (scrolled() >= place.y - 2) break;
    await wait(150);
  }
  for (const mark of place.sheets) await press(mark, false);
  for (const name of events) removeEventListener(name, stop, { capture: true });
}
