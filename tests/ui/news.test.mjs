// A page opens from what the device kept, and is told once that has changed. Every part of it must
// hear that: a tab with its own data went on showing a role as taken after its helper had left it.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import './load.mjs';

const { checkPage, onPull, onReturn, showNews } = await import('#lib/stores/returns.ts');

test('news reaches the page and its parts, once each', () => {
  const told = [];
  const leave = [
    onReturn(
      () => told.push('page checks'),
      () => told.push('page renews'),
    ),
    onPull(() => told.push('its tab')),
  ];
  showNews();
  assert.deepEqual(told.splice(0), ['page checks', 'its tab']);
  checkPage();
  assert.deepEqual(
    told.splice(0),
    ['page checks'],
    'coming back asks only what knows how to check',
  );
  for (const go of leave) go();
  showNews();
  assert.deepEqual(told, []);
});
