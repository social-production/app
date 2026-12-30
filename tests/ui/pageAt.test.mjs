// Which page an address is, for the page that shows in one go (ADR 0205).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import './load.mjs';

const { pageAt } = await import('#lib/features/shell/pageAt.ts');

test('the app on Linux, Mac and iPhone opens on Home, which waits to be whole', () => {
  const start = { pathname: '', searchParams: new URLSearchParams() }; // `tauri://localhost`
  assert.equal(pageAt(start), '/');
  assert.equal(pageAt(new URL('http://tauri.localhost')), '/'); // Windows and Android
});

test('a form shows at once, and each chat is a page of its own', () => {
  assert.equal(pageAt(new URL('http://x/create')), '');
  assert.notEqual(pageAt(new URL('http://x/messages?conversation=a')), pageAt(new URL('http://x/messages')));
});
