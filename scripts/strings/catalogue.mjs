/** Reads the translations in ui/src/lib/i18n/<code>/*.ts and compares them with the English. */
import fs from 'node:fs';
import path from 'node:path';
import { parse } from '@typescript-eslint/parser';

const value = (node) => {
  if (node.type === 'Literal') return node.value;
  if (node.type === 'TemplateLiteral') return node.quasis[0].value.cooked;
  return Object.fromEntries(node.properties.map((p) => [keyOf(p), value(p.value)]));
};
const keyOf = (p) => p.key.value ?? p.key.name;

/** [{ code, entries: Map<english, string | forms>, twice: string[] }] */
export function catalogues(root) {
  const base = path.join(root, 'ui', 'src', 'lib', 'i18n');
  const codes = fs.readdirSync(base, { withFileTypes: true }).filter((d) => d.isDirectory());
  return codes.map(({ name: code }) => {
    const entries = new Map();
    const twice = [];
    const files = fs.readdirSync(path.join(base, code)).filter((f) => f.endsWith('.ts'));
    for (const f of files.sort()) {
      const ast = parse(fs.readFileSync(path.join(base, code, f), 'utf8'), { range: true });
      for (const node of ast.body) {
        const object = node.declaration?.declarations?.[0]?.init;
        if (object?.type !== 'ObjectExpression') continue;
        for (const p of object.properties) {
          if (p.type !== 'Property') continue;
          if (entries.has(keyOf(p))) twice.push(keyOf(p));
          entries.set(keyOf(p), value(p.value));
        }
      }
    }
    return { code, entries, twice };
  });
}

export const slotsOf = (text) => [...new Set(text.match(/\{\w+\}/g) ?? [])].sort();

/** The language's plural forms, and which of them stand for more than one number. */
function formsOf(code) {
  const rules = new Intl.PluralRules(code);
  const counts = {};
  for (let n = 0; n <= 200; n++) counts[rules.select(n)] = (counts[rules.select(n)] ?? 0) + 1;
  const every = rules.resolvedOptions().pluralCategories;
  return { every, needsNumber: every.filter((c) => (counts[c] ?? 0) > 1) };
}

/** What's wrong with a language's entries: slots that differ from the English. */
export function slotProblems({ code, entries }, english) {
  const { needsNumber } = formsOf(code);
  const out = [];
  for (const [key, entry] of entries) {
    if (!english.has(key)) continue;
    const want = slotsOf(key);
    const forms = typeof entry === 'string' ? { '': entry } : entry;
    for (const [form, text] of Object.entries(forms)) {
      const got = slotsOf(text);
      // "one member" may drop the number where the form only ever means that one number.
      const free = form && !needsNumber.includes(form) ? ['{n}'] : [];
      const missing = want.filter((s) => !got.includes(s) && !free.includes(s));
      const extra = got.filter((s) => !want.includes(s));
      if (missing.length || extra.length)
        out.push({ code, key, form, missing: missing.join(' '), extra: extra.join(' ') });
    }
  }
  return out;
}

/** True when the language says this text: plural texts need every form the language has. */
export function hasText({ code, entries }, { text, plural }) {
  const entry = entries.get(text);
  if (entry === undefined) return false;
  if (!plural) return typeof entry === 'string';
  if (typeof entry === 'string') return false;
  return formsOf(code).every.every((c) => entry[c] !== undefined || missingIsFine(code, c));
}

/** Forms only fractions or huge round numbers use: `plural()` falls back to `other` or `many`. */
const missingIsFine = (code, form) =>
  (code === 'ru' && form === 'other') || (['es', 'fr', 'pt'].includes(code) && form === 'many');

/** app.html picks the language before the app starts, so it must know the same ones (ADR 0166). */
export function languageProblems(root) {
  const ui = path.join(root, 'ui', 'src');
  const page = fs.readFileSync(path.join(ui, 'app.html'), 'utf8');
  const list = fs.readFileSync(path.join(ui, 'lib', 'i18n', 'languages.ts'), 'utf8');
  const listed = (name) =>
    [...(page.match(new RegExp(`var ${name} = \\{([^}]*)\\}`))?.[1] ?? '').matchAll(/(\w+):/g)]
      .map((m) => m[1])
      .sort()
      .join(' ');
  const lines = [...list.matchAll(/\{ value: '(\w+)'.*\}/g)].filter((m) => m[1] !== 'en');
  const codes = (rows) =>
    rows
      .map((m) => m[1])
      .sort()
      .join(' ');
  const out = [];
  if (listed('words') !== codes(lines))
    out.push('ui/src/app.html: `words` must list the languages in i18n/languages.ts');
  const rtl = codes(lines.filter((m) => m[0].includes('rtl: true')));
  if (rtl.split(' ').some((c) => c && !listed('rightToLeft').split(' ').includes(c)))
    out.push('ui/src/app.html: `rightToLeft` lacks a right-to-left language');
  return out;
}
