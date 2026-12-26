// One name for one thing (docs/GLOSSARY.md): words the app gave up don't come back.
// Run: npm run test -w ui
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const list = readFileSync(new URL('../../docs/STRINGS.md', import.meta.url), 'utf8');
const texts = list
  .split('\n')
  .filter((line) => line.startsWith('| ') && line.includes('.svelte'))
  .map((line) => line.split('|')[1].trim());

/** [the word given up, the one to use] */
const GONE = [
  [/organiser/i, 'organizer'],
  [/^Service settings$/, 'Request settings'],
  [/^(Open n|N)etworks$/, 'Channels and communities'],
  [/^(Holders|Legal holder|Frozen holder)$/, 'Holding body'],
  [/^Participation$|Participation tab/, 'Take part'],
  [/^Create thread$/, 'New thread'],
  [/^Default location$/, 'Starting place'],
  [/^Delete chat$/, 'Hide chat'],
  [/^Public events (need|stay)/, 'nothing: a public event starts as a proposal'],
];

for (const [word, use] of GONE)
  test(`${word} is now ${use}`, () => {
    assert.ok(texts.length > 1000, 'the list of texts was read');
    assert.deepEqual(
      texts.filter((text) => word.test(text)),
      [],
    );
  });
