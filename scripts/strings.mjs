#!/usr/bin/env node
/**
 * The list of every text people see in the app (ADR 0164), docs/STRINGS.md.
 *
 *   node scripts/strings.mjs               rewrite docs/STRINGS.md and say what was found
 *   node scripts/strings.mjs --check       fail if the list is out of date, if visible text
 *                                          isn't wrapped, if a language lacks a text, or if a
 *                                          translation's {slots} differ (scripts/check-fast.sh)
 *   node scripts/strings.mjs --missing ru  print the texts a language doesn't have yet
 *
 * What counts as text people see is decided in scripts/strings/rules.mjs.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { catalogues, hasText, languageProblems, slotProblems } from './strings/catalogue.mjs';
import { outsideTexts } from './strings/outside.mjs';
import { render } from './strings/render.mjs';
import { SENT_FILLED, WAITING } from './strings/rules.mjs';
import { scanAll } from './strings/scan.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const target = path.join(root, 'docs', 'STRINGS.md');

function collect(scans) {
  const texts = new Map();
  const sent = new Map();
  const add = (map, text, file, more = {}) => {
    const entry = map.get(text) ?? { text, files: new Set(), plural: false, one: '' };
    entry.files.add(file);
    map.set(text, Object.assign(entry, more));
  };
  for (const scan of scans) {
    for (const k of scan.keys)
      add(texts, k.text, scan.file, k.one === undefined ? {} : { plural: true, one: k.one });
    for (const text of scan.sent) add(sent, text, scan.file);
  }
  const sorted = (map) => [...map.values()].sort((a, b) => (a.text < b.text ? -1 : 1));
  return { texts: sorted(texts), sent: sorted(sent) };
}

function gather() {
  const scans = scanAll(root);
  const { texts, sent } = collect(scans);
  const outside = outsideTexts(root);
  const languages = catalogues(root);
  const all = [...texts, ...outside];
  for (const entry of all)
    entry.languages = languages.filter((l) => hasText(l, entry)).map((l) => l.code);
  const loose = scans.flatMap((s) => s.loose.map((l) => ({ ...l, file: s.file })));
  return {
    texts,
    sent,
    outside,
    languages,
    english: new Set(all.map((e) => e.text)),
    loose: loose.filter((l) => !WAITING.includes(l.file)),
    waiting: loose.filter((l) => WAITING.includes(l.file)),
  };
}

function report(found) {
  const { texts, sent, outside, languages, english, loose, waiting } = found;
  console.log(`${texts.length} texts in the app, ${sent.length} it sends to other people,`);
  console.log(`${outside.length} from the zomes, the seed node and the native app.`);
  console.log(`${loose.length} not wrapped, ${waiting.length} waiting (rules.mjs WAITING).`);
  for (const l of languages) {
    const missing = texts.filter((e) => !e.languages.includes(l.code)).length;
    const errors = outside.filter((e) => !e.languages.includes(l.code)).length;
    const unused = [...l.entries.keys()].filter((k) => !english.has(k)).length;
    console.log(
      `${l.code}: ${texts.length - missing} of ${texts.length} translated, ${missing} missing, ` +
        `${errors} outside texts missing, ${unused} entries no longer used, ` +
        `${l.twice.length} listed twice.`,
    );
  }
}

function problems(found, page) {
  const out = found.loose.map(
    (l) => `ui/src/${l.file}:${l.line}: wrap this in t(), plural() or msg(): ${l.text}`,
  );
  for (const l of found.languages)
    for (const p of slotProblems(l, found.english))
      out.push(
        `${p.code}${p.form ? ` (${p.form})` : ''}: "${p.key}" ` +
          [p.missing && `lacks ${p.missing}`, p.extra && `has an unknown ${p.extra}`]
            .filter(Boolean)
            .join(' and '),
      );
  // Sentences that arrive with their value filled in are found by pattern, from a list.
  const inApp = new Set(found.texts.map((e) => e.text));
  for (const e of found.outside)
    if (/\{\w*\}/.test(e.text) && !inApp.has(e.text) && !SENT_FILLED.includes(e.text))
      out.push(`${[...e.files][0]}: add "${e.text}" to ui/src/lib/services/serverTexts.ts`);
  // Nothing goes live half translated (owner, 23 Dec 2026): every language needs every text.
  const everything = [
    ...found.texts,
    ...found.outside.filter((e) => !SENT_FILLED.includes(e.text)),
  ];
  for (const l of found.languages) {
    const missing = everything.filter((e) => !e.languages.includes(l.code));
    if (missing.length)
      out.push(
        `${l.code}: ${missing.length} not translated, e.g. ${JSON.stringify(missing[0].text)}. ` +
          `See them with node scripts/strings.mjs --missing ${l.code}, add them in ui/src/lib/i18n/${l.code}/`,
      );
  }
  out.push(...languageProblems(root));
  if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== page)
    out.push('docs/STRINGS.md is out of date: run node scripts/strings.mjs');
  return out;
}

const [mode, code] = process.argv.slice(2);
const found = gather();
const page = render(found);

if (mode === '--missing') {
  for (const e of [...found.texts, ...found.outside])
    if (!e.languages.includes(code)) console.log(JSON.stringify(e.text));
} else if (mode === '--check') {
  const wrong = problems(found, page);
  wrong.forEach((line) => console.error(`✗ ${line}`));
  if (wrong.length) {
    console.error(`${wrong.length} problem(s) with the app's texts: see docs/decisions/0164`);
    process.exit(1);
  }
  console.log('✓ texts ok');
} else {
  fs.writeFileSync(target, page);
  report(found);
  found.loose.forEach((l) => console.log(`not wrapped: ui/src/${l.file}:${l.line} ${l.text}`));
}
