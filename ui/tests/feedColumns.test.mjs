// How many columns of a feed fit, and that more posts never move the cards already there (ADR 0203).
import assert from 'node:assert/strict';
import test from 'node:test';

import {
  columnsThatFit,
  dealCards,
  DEFAULT_LOOK,
  lookFrom,
  lookIn,
} from '../src/lib/domain/feedColumns.ts';

test('a column is never narrower than 380 px, and there are three at most', () => {
  assert.equal(columnsThatFit(0), 1);
  assert.equal(columnsThatFit(775), 1);
  assert.equal(columnsThatFit(776), 2);
  assert.equal(columnsThatFit(1171), 2);
  assert.equal(columnsThatFit(1172), 3);
  assert.equal(columnsThatFit(5000), 3);
});

test('nobody chose: one plain column of 960 px, wider than the old 720', () => {
  assert.deepEqual(lookFrom(null), { columns: 1, width: 960, cards: false });
  assert.equal(lookIn(DEFAULT_LOOK, 1162).total, 960);
  assert.equal(lookIn(DEFAULT_LOOK, 800).total, 800);
});

test('fewer columns show while they do not fit, and the choice returns with the space', () => {
  const chosen = { columns: 3, width: 560, cards: true };
  assert.equal(lookIn(chosen, 1162).columns, 2);
  assert.equal(lookIn(chosen, 700).columns, 1);
  assert.equal(lookIn(chosen, 1904).columns, 3);
  assert.equal(chosen.columns, 3);
});

test('the feed is never wider than its room', () => {
  for (let room = 380; room < 3000; room += 7)
    for (const columns of [1, 2, 3])
      for (const width of [380, 560, 960, 4000])
        assert.ok(lookIn({ columns, width, cards: false }, room).total <= room, `${room}`);
});

test('a saved choice that makes no sense falls back to the default', () => {
  for (const bad of ['x', 7, {}, { columns: 9, width: -1, cards: 'yes' }])
    assert.deepEqual(lookFrom(bad), DEFAULT_LOOK);
});

test('cards go to the columns in turn, and the end goes across', () => {
  const card = (height) => ({ height, wide: false });
  const { placed, height } = dealCards(
    [card(100), card(50), card(30), card(200), { height: 20, wide: true }],
    2,
    10,
  );
  assert.deepEqual(placed, [
    { top: 0, column: 0 },
    { top: 0, column: 1 },
    { top: 110, column: 0 },
    { top: 60, column: 1 },
    { top: 270, column: null },
  ]);
  assert.equal(height, 290);
});

test('more posts at the end move nothing that was there', () => {
  const cards = Array.from({ length: 40 }, (_, i) => ({
    height: 80 + ((i * 37) % 90),
    wide: false,
  }));
  const before = dealCards(cards.slice(0, 20), 3, 16).placed;
  assert.deepEqual(dealCards(cards, 3, 16).placed.slice(0, 20), before);
});

test('the mark that asks for more posts lies inside the feed, or it would never be seen', () => {
  const { placed, height } = dealCards(
    [
      { height: 100, wide: false },
      { height: 0, wide: true },
    ],
    2,
    16,
  );
  assert.equal(placed[1].top, 116);
  assert.equal(height, 116);
});
