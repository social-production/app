import { LANGUAGES, type Entry, type LanguageInfo } from './languages.ts';

export { LANGUAGES, type LanguageInfo } from './languages.ts';

/**
 * The app's words in the reader's language (ADR 0114). The English text is the key:
 * `t('Home')` is "Home" in English and the catalogue's entry in another language; anything
 * missing stays English. `{name}` slots are filled from `vars`. People's own words are never
 * passed through here.
 */
export type Language = string;

const KEY = 'sp_language';
const known = (code: string | null | undefined): LanguageInfo | undefined =>
  LANGUAGES.find((l) => l.value === code);

/** What `app.html` set before the app started: the language, and its words (ADR 0166). */
const page = globalThis as {
  spLanguage?: string;
  spWords?: Record<string, Entry>;
  spWordsFor?: string;
};

const current: LanguageInfo = known(page.spLanguage) ?? (LANGUAGES[0] as LanguageInfo);
export const language: Language = current.value;
/** Null in English, and when the words failed to arrive: the English shows instead. */
const catalogue = page.spWordsFor === language ? (page.spWords ?? null) : null;

/** Arabic reads from the right: "next" is to the left. */
export const rightToLeft = current.rtl === true;

/** Switch language: kept on this device, and the app reloads in it. */
export function setLanguage(next: Language): void {
  if (next === language || !known(next)) return;
  try {
    localStorage.setItem(KEY, next);
    // Pages and the activity rail kept on this device (pageCopies.ts, activityRail.svelte.ts)
    // hold words in the old language.
    for (const key of Object.keys(localStorage))
      if (/^(project-page:|rail-cache-)/.test(key)) localStorage.removeItem(key);
  } catch {
    // Storage refused: the reload below still shows the choice until the app closes.
  }
  location.reload();
}

/** The device's own form of the chosen language (en-US, en-GB…), else the language's default. */
function regional(): string {
  const device = typeof navigator === 'undefined' ? '' : (navigator.language ?? '');
  const own = device.toLowerCase().split('-')[0] === current.value ? device : current.locale;
  // Dates in the everyday calendar and 0–9 digits everywhere: some regions default to others
  // (ar-SA, ar-EG, bn-BD), and the numbers inside sentences are always 0–9.
  return `${own.split('-u-')[0]}-u-ca-gregory-nu-latn`;
}

const shownLocale = regional();

/** The locale for dates and numbers. */
export const locale = (): string => shownLocale;

/** In Arabic, a name or number from elsewhere keeps its own direction inside the sentence. */
const placed = (value: string | number): string =>
  rightToLeft ? `\u2068${value}\u2069` : String(value);

const fill = (text: string, vars?: Record<string, string | number>): string =>
  vars
    ? text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? placed(vars[k] ?? '') : m))
    : text;

/** A word with two meanings carries a hint for translators, never shown: `t('Open [state]')`. */
const bare = (text: string): string =>
  text.endsWith(']') ? text.replace(/ \[[a-z]+\]$/, '') : text;

export function t(text: string, vars?: Record<string, string | number>): string {
  const hit = catalogue?.[text];
  return fill(typeof hit === 'string' ? hit : bare(text), vars);
}

/**
 * Marks English text that is translated later, where it is shown (`t(label)`): use it when the
 * code also compares or saves the English word. Everywhere else, use `t()` in place. It returns
 * the text as it is, and puts it in the list of the app's words (ADR 0164, docs/STRINGS.md).
 */
export const msg = <const T extends string>(text: T): T => text;

const rules = new Intl.PluralRules(current.locale);

/**
 * A count and its noun: `plural(n, '{n} member', '{n} members')`. Other languages key on the
 * English plural, with a form for each of their plural categories (Russian: one, few, many).
 */
export function plural(
  n: number,
  one: string,
  other: string,
  vars?: Record<string, string | number>,
): string {
  const all = { n: n.toLocaleString(shownLocale), ...vars };
  const hit = catalogue?.[other];
  if (hit && typeof hit === 'object') {
    const form = hit[rules.select(n)] ?? hit.other ?? hit.many;
    if (form) return fill(form, all);
  }
  return fill(n === 1 ? one : other, all);
}
