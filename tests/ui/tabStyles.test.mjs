// A detail page's tabs sit in the loading gate's element, inside the card (ADR 0205). Rules that
// looked for them straight in the card stopped working: a project's chat was a thin strip on a phone.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const STYLES = new URL('../../ui/src/lib/components/styles/', import.meta.url).pathname;
const TABS = 'context-tab|participation-tab|chat-tab|tab-panel|chat-shell|request-chat';
const PAST_THE_GATE = new RegExp(
  `\\.(hero-card|chat-tab-active)(:has\\()?\\s*>\\s*\\.(${TABS})\\b`,
);

test('style rules find the tabs inside the loading gate', () => {
  const files = readdirSync(STYLES, { recursive: true }).filter((f) => f.endsWith('.css'));
  assert.ok(files.length > 50);
  const wrong = files.filter((f) => PAST_THE_GATE.test(readFileSync(join(STYLES, f), 'utf8')));
  assert.deepEqual(wrong, []);
});
