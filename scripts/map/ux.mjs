// The part of docs/UX_MAP.md about screens, bars, sheets and menus, made from the platform map.
const cell = (text) => text.replaceAll('|', '\\|');
const short = (file) => `\`${file.replace(/^(features|components)\//, (m) => (m === 'features/' ? 'f/' : 'c/'))}\``;

const row = (i) =>
  `| \`${i.id}\` | ${cell(i.name)} | ${[i.file, ...(i.also ?? [])].map(short).join(', ')} | ${i.data ? short(i.data) : ''} | ${i.tests.join(', ')} |`;

export function uxSection({ areas, shared, items }) {
  const of = (area, kinds) => items.filter((i) => i.area === area && kinds.includes(i.kind));
  const table = (rows) =>
    rows.length ? ['', '| Id | Name | Component, and its parts | State | Browser test |', '| --- | --- | --- | --- | --- |', ...rows.map(row)] : [];
  return [
    '## Every screen, bar, sheet and menu',
    '',
    `${items.length} places. The same list with pictures, plain words and how to get to each one is [docs/map/index.html](map/index.html);`,
    'as data it is [map/map.json](map/map.json). `f/` is `ui/src/lib/features/`, `c/` is `ui/src/lib/components/`, and tests are `tests/e2e/<name>.mjs`.',
    ...areas.flatMap(({ area }) => [
      '',
      `### ${area}`,
      ...table(of(area, ['screen', 'bar'])),
      ...(of(area, ['popup']).length ? ['', '**Popups and forms**', ...table(of(area, ['popup']))] : []),
    ]),
    '',
    '### Shared frames',
    '',
    ...Object.entries(shared).map(([file, why]) => `- ${short(file)}: ${why}`),
  ].join('\n');
}
