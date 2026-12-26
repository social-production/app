// The platform map's data: the hand-written parts (docs/map/parts/*.json) joined with what the code
// says itself: addresses, who may open them, the data file, what each place leads to, its picture.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
export const lib = join(root, 'ui/src/lib');
export const routesDir = join(root, 'ui/src/routes');
export const mapDir = join(root, 'docs/map');
export const LIVE = 'https://ui-production-333c.up.railway.app';

const read = (path) => readFileSync(path, 'utf8');
export const code = (file) => (existsSync(join(lib, file)) ? read(join(lib, file)) : '');

/** Every address of the app: `/projects/[id]` → whether someone signed out may open it. */
export function routes() {
  const pages = readdirSync(routesDir, { recursive: true }).filter((f) => f.endsWith('+page.svelte'));
  return new Map(
    pages.sort().map((f) => {
      const gate = /<AccountGate\b([^>]*)>/.exec(read(join(routesDir, f)));
      return [`/${dirname(f)}`.replace(/\/\.$/, '/'), !gate || /\bguests\b/.test(gate[1])];
    }),
  );
}

export const routeOf = (item) => item.route?.split(/[?#]/)[0];

/** The file that holds a component's state: the first `…State.svelte.ts` (or store) it imports. */
function dataFile(item) {
  if (item.data) return item.data;
  for (const file of [item.file, ...(item.also ?? [])]) {
    for (const [, path] of code(file).matchAll(/from '([^']+State\.svelte\.ts)'/g)) {
      const found = path.startsWith('#lib/') ? path.slice(5) : normalize(join(dirname(file), path));
      if (existsSync(join(lib, found))) return found;
    }
  }
  return null;
}

const SCREENS = ['screen', 'tab', 'part'];
/** screens and tabs, bars, or popups: what the page's first filter shows. */
export const kindOf = ({ type }) => (SCREENS.includes(type) ? 'screen' : type === 'toolbar' ? 'bar' : 'popup');
const isForm = (item) =>
  item.type === 'step' || (kindOf(item) === 'popup' && /<textarea|<CreateSheet|<EditSheet/.test(code(item.file)));

export function load() {
  const files = readdirSync(join(mapDir, 'parts')).filter((f) => /^\d.*\.json$/.test(f)).sort();
  const areas = files.map((f) => ({ file: `docs/map/parts/${f}`, ...JSON.parse(read(join(mapDir, 'parts', f))) }));
  const shared = JSON.parse(read(join(mapDir, 'parts/shared.json')));
  const open = routes();
  const all = areas.flatMap((a) => a.items.map((item) => ({ ...item, area: a.area })));
  const byId = new Map(all.map((i) => [i.id, i]));
  const live = (item) => {
    const route = routeOf(item);
    return item.who === 'anyone' && route && open.get(route) && !route.includes('[') ? LIVE + item.route : null;
  };
  /** The nearest screen above this one that has a live address, for what has none of its own. */
  const above = (item, seen = new Set()) => {
    if (item.who !== 'anyone' || seen.has(item.id)) return null;
    seen.add(item.id);
    for (const [id] of item.from) {
      const up = byId.get(id);
      if (up && live(up)) return { id, url: live(up) };
    }
    for (const [id] of item.from) {
      const found = byId.get(id) && above(byId.get(id), seen);
      if (found) return found;
    }
    return null;
  };
  const items = all.map((item) => ({
    id: item.id,
    area: item.area,
    name: item.name,
    type: item.type,
    kind: kindOf(item),
    form: item.form ?? isForm(item),
    for: item.for,
    from: item.from,
    leads: all.filter((o) => o.from.some(([id]) => id === item.id)).map((o) => o.id),
    ...(item.reach ? { reach: item.reach } : {}),
    who: item.who,
    ...(item.but ? { but: item.but } : {}),
    on: item.on ?? 'both',
    ...(item.route ? { route: item.route } : {}),
    ...(live(item) ? { live: live(item) } : above(item) ? { liveNear: above(item) } : {}),
    file: item.file,
    ...(item.also ? { also: item.also } : {}),
    ...(dataFile(item) ? { data: dataFile(item) } : {}),
    tests: [...(item.test ?? []), ...(item.sheet ? ['sheets'] : [])],
    ...(item.nopic ? { nopic: item.nopic } : { picture: `pictures/${item.id}.webp` }),
    ...(item.sheet ? { sheet: item.sheet } : {}),
  }));
  return { areas, shared, items, routes: open };
}

/** docs/map/map.json: everything about every place, for people and programs that want one file. */
export function asJson({ areas, items }) {
  return `${JSON.stringify({ about: 'Made by scripts/map.mjs from docs/map/parts and the code. Do not edit.', files: 'file, also and data are under ui/src/lib; tests are tests/e2e/<name>.mjs', areas: areas.map(({ area, about }) => ({ area, about })), items }, null, 1)}\n`;
}

/** How many of each kind, and how many pictures. */
export function counts(items) {
  const by = {};
  for (const { type } of items) by[type] = (by[type] ?? 0) + 1;
  return { by, pictures: items.filter((i) => i.picture).length, without: items.filter((i) => i.nopic) };
}
