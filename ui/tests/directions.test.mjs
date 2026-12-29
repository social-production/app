// "Your map app" on a phone without one (29 Dec 2026): Chrome opened an empty tab for a geo: link, so in
// a browser the link names Google Maps' own page to open instead.
import assert from 'node:assert/strict';
import test from 'node:test';

import { directionsApps } from '../src/lib/domain/directions.ts';

const to = { latitude: -37.8183, longitude: 144.9671, label: 'Flinders (steps); end' };
const phone = (inApp) => directionsApps(to, 'android', inApp).find((app) => app.id === 'phone');

test('in a browser the link carries the page to open without a map app', () => {
  const { href } = phone(false);
  assert.match(href, /^intent:-37\.8183,144\.9671\?q=.*#Intent;scheme=geo;/);
  const parts = href.split('#Intent;')[1].split(';');
  assert.deepEqual(
    parts.map((p) => p.split('=')[0]),
    ['scheme', 'S.browser_fallback_url', 'end'],
  );
  assert.equal(
    decodeURIComponent(parts[1].split('=')[1]),
    'https://www.google.com/maps/dir/?api=1&destination=-37.8183,144.9671',
  );
});

test('the Android app keeps geo:, and is told what to open instead', () => {
  assert.match(phone(true).href, /^geo:-37\.8183,144\.9671\?q=/);
  assert.match(phone(true).instead, /^https:\/\/www\.google\.com\/maps/);
});
