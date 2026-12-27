// The country a Home area is in, for the commons (which holding body covers you). Run: npm run test -w ui
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { countryOfArea, townOf } from '../src/lib/domain/homeCountry.ts';

test('an area that names its country says it itself', () => {
  assert.equal(countryOfArea('Fitzroy, Australia', []), 'AU');
  assert.equal(countryOfArea('Leeds, UK', []), 'GB');
});

test('two letters are a state, not a country', () => {
  assert.equal(countryOfArea('Hamburg, DE', []), null);
  assert.equal(countryOfArea('Portland, OR', []), null);
});

test('the place that was picked for this same area says it', () => {
  const picked = { area: 'Fitzroy, Victoria', country: 'Australia' };
  assert.equal(countryOfArea('Fitzroy, Victoria', [picked]), 'AU');
  assert.equal(countryOfArea('Leeds, England', [picked]), null, 'an older pick is of no use');
});

test('no area, no country', () => {
  assert.equal(countryOfArea('  ', [{ area: '', country: 'Australia' }]), null);
});

test('where this device is becomes a town, never a street or a house number', () => {
  assert.equal(
    townOf('76, Greeves Street, Fitzroy, Melbourne, Victoria, 3065, Australia'),
    'Fitzroy, Melbourne',
  );
  assert.equal(townOf('Fitzroy'), 'Fitzroy');
});
