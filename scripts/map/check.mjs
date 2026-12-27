// What makes the platform map wrong: a page, sheet or menu it leaves out, or something it names that
// is gone. Each message says what to do.
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { SHEET } from '../../tests/sheets/covered.mjs';
import { code, lib, mapDir, root, routeOf } from './data.mjs';

const TYPES = ['screen', 'tab', 'part', 'step', 'sheet', 'dialog', 'menu', 'popup', 'panel', 'viewer', 'notice', 'toolbar'];
const WHO = ['anyone', 'member', 'full', 'organizer', 'moderator', 'founder'];
const MENU = /role="(menu|tablist)"|<IconPopoverMenu\b|<IconMenuButton\b/;
const KEYS = ['id', 'name', 'type', 'for', 'from', 'who', 'file', 'area'];
const LIMIT = 10 * 1024 * 1024;

const addIt = 'Add it to the right file in docs/map/parts, then run: node scripts/map.mjs';

export function problems({ areas, shared, items, routes }) {
  const wrong = [];
  const say = (text) => wrong.push(text);
  const ids = new Set();
  for (const item of areas.flatMap((a) => a.items.map((i) => ({ ...i, area: a.area })))) {
    const { id } = item;
    for (const key of KEYS) if (item[key] === undefined) say(`${id ?? item.name} has no "${key}"`);
    if (ids.has(id)) say(`two places are called ${id}`);
    ids.add(id);
    if (!/^[a-z-]+\.[a-z0-9-]+$/.test(id)) say(`${id}: an id is two words with a dot, such as project.history`);
    if (!TYPES.includes(item.type)) say(`${id}: "${item.type}" is not one of ${TYPES.join(', ')}`);
    if (!WHO.includes(item.who)) say(`${id}: who "${item.who}" is not one of ${WHO.join(', ')}`);
    if (item.route && !routes.has(routeOf(item))) say(`${id}: there is no page ${routeOf(item)} any more`);
    if (item.route && item.who === 'anyone' && routes.get(routeOf(item)) === false)
      say(`${id}: ${routeOf(item)} needs an account, so who can't be "anyone"`);
    for (const file of [item.file, ...(item.also ?? []), ...(item.data ? [item.data] : [])])
      if (!existsSync(join(lib, file))) say(`${id}: ui/src/lib/${file} is gone`);
    for (const test of item.test ?? [])
      if (!existsSync(join(root, `tests/e2e/${test}.mjs`))) say(`${id}: tests/e2e/${test}.mjs is gone`);
    if (!item.from?.length && !item.reach) say(`${id}: say how people get there ("from"), or why nobody can ("reach")`);
  }
  for (const item of items)
    for (const [id] of item.from) if (!ids.has(id)) say(`${item.id}: is reached from ${id}, which is not on the map`);

  const mapped = new Set(items.map(routeOf).filter(Boolean));
  for (const route of routes.keys()) if (!mapped.has(route)) say(`the page ${route} is not on the map. ${addIt}`);

  const named = new Set([...Object.keys(shared), ...items.flatMap((i) => [i.file, ...(i.also ?? [])])]);
  for (const file of Object.keys(shared)) if (!existsSync(join(lib, file))) say(`docs/map/parts/shared.json names ${file}, which is gone`);
  for (const file of readdirSync(lib, { recursive: true }).filter((f) => f.endsWith('.svelte'))) {
    const text = code(file);
    if (!named.has(file) && (SHEET.test(text) || MENU.test(text)))
      say(`ui/src/lib/${file} opens a sheet, popup or menu, or has tabs, that is not on the map. ${addIt}`);
  }
  return [...wrong, ...pictureProblems(items)];
}

function pictureProblems(items) {
  const folder = join(mapDir, 'pictures');
  const there = new Set(existsSync(folder) ? readdirSync(folder) : []);
  const wanted = new Set(items.filter((i) => i.picture).map((i) => `${i.id}.webp`));
  const size = [...there].reduce((sum, f) => sum + statSync(join(folder, f)).size, 0);
  return [
    ...items.filter((i) => i.picture && !there.has(`${i.id}.webp`)).map(
      (i) => `${i.id} has no picture: run ONLY=${i.id} node scripts/map-pictures.mjs, or write why it can't have one ("nopic")`,
    ),
    ...[...there].filter((f) => !wanted.has(f)).map((f) => `docs/map/pictures/${f} belongs to nothing on the map: delete it`),
    ...(size > LIMIT ? [`the pictures are ${(size / 1024 / 1024).toFixed(1)} MB together; 10 MB is the most`] : []),
  ];
}
