// Pull down to reload (ADR 0206): which way a finger goes, how far the page follows, and where.
import assert from 'node:assert/strict';
import test from 'node:test';

import { follow, pullsToReload, ready, wayOf } from '../src/lib/domain/pullToReload.ts';

test('only a finger going clearly down pulls', () => {
  assert.equal(wayOf(2, 5), 'unsure');
  assert.equal(wayOf(3, 30), 'down');
  assert.equal(wayOf(25, 30), 'other', 'slanted');
  assert.equal(wayOf(60, 4), 'other', 'sideways');
  assert.equal(wayOf(0, -30), 'other', 'scrolling down the page');
});

test('the page follows, slower than the finger, and stops', () => {
  assert.equal(follow(-20), 0);
  assert.ok(follow(60) > 0 && follow(60) < 60);
  assert.equal(follow(130), 74);
  assert.equal(follow(600), 74);
  assert.deepEqual([ready(129), ready(130)], [false, true]);
});

test('maps, forms and pages with nothing to load do not pull', () => {
  for (const path of ['/map', '/create/project', '/onboarding', '/about', '/privacy'])
    assert.equal(pullsToReload(path), false, path);
  for (const path of [
    '/',
    '/messages',
    '/notifications',
    '/projects/x',
    '/threads/x',
    '/assets',
    '/channels/a',
    '/profile',
  ])
    assert.equal(pullsToReload(path), true, path);
});
