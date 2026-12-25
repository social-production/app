// docs/map/index.html: one page with everything in it but the pictures, which sit beside it. It opens
// from disk and makes no network calls.
import { readFileSync } from 'node:fs';

import { counts } from './data.mjs';
import { NODES, links } from './overview.mjs';

const part = (name) => readFileSync(new URL(`./page/${name}`, import.meta.url), 'utf8').trim();
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Counted in the words people use, not in the map's own types. */
export function summary(items) {
  const { by, pictures, without } = counts(items);
  const sum = (...types) => types.reduce((n, t) => n + (by[t] ?? 0), 0);
  return {
    lines: [
      plural(sum('screen'), 'screen'),
      plural(sum('tab'), 'tab'),
      plural(sum('part'), 'part of a screen', 'parts of screens'),
      plural(sum('sheet', 'popup', 'panel', 'viewer', 'notice'), 'sheet and popup', 'sheets and popups'),
      plural(sum('dialog'), 'small question'),
      plural(sum('menu'), 'menu'),
      plural(sum('toolbar'), 'button bar'),
      plural(sum('step'), 'form step'),
    ],
    pictures,
    without,
  };
}

export function page(map) {
  const { lines, pictures, without } = summary(map.items);
  const data = {
    areas: map.areas.map(({ area, about }) => ({ area, about })),
    items: map.items.map(({ sheet: _, ...item }) => item),
    nodes: NODES,
    links: links(map.items),
  };
  const json = JSON.stringify(data).replaceAll('<', '\\u003c');
  const fill = {
    STYLE: part('style.css'),
    SCRIPT: `${part('overview.js')}\n${part('page.js')}`,
    DATA: json,
    TOTAL: String(map.items.length),
    COUNTS: lines.join(', '),
    PICTURES: `${pictures} have a picture${without.length ? `; ${without.length} can’t have one, and say why` : ''}.`,
  };
  return `${part('page.html').replace(/\{\{([A-Z]+)\}\}/g, (_, key) => fill[key])}\n`;
}
