// The list, the search and filters, and one place seen large. Runs in the page.
const WHO = { anyone: 'Anyone, also signed out', member: 'Everyone with an account', full: 'Full members', organizer: 'Organizers', moderator: 'Moderators', founder: 'Founders' };
// Who sees what: each kind of person, and the places they can see.
const PEOPLE = [
  ['all', 'Anyone at all', () => true],
  ['out', 'Signed out', (i) => i.who === 'anyone'],
  ['new', 'New member', (i) => ['anyone', 'member'].includes(i.who) && !onlyOut(i)],
  ['full', 'Full member', (i) => ['anyone', 'member', 'full'].includes(i.who) && !onlyOut(i)],
  ['organizer', 'Organizer', (i) => ['anyone', 'member', 'organizer'].includes(i.who) && !onlyOut(i)],
  ['moderator', 'Moderator', (i) => ['anyone', 'member', 'moderator'].includes(i.who) && !onlyOut(i)],
  ['founder', 'Founder', (i) => ['anyone', 'member', 'full', 'founder'].includes(i.who) && !onlyOut(i)],
];
const onlyOut = (i) => /^Only while signed out/.test(i.but ?? '');
const KINDS = [
  ['all', 'Everything', () => true],
  ['screen', 'Screens and tabs', (i) => i.kind === 'screen'],
  ['popup', 'Popups', (i) => i.kind === 'popup' && i.type !== 'step'],
  ['form', 'Forms', (i) => i.form],
  ['bar', 'Button bars', (i) => i.kind === 'bar'],
];
const ON = [['all', 'Phone and computer', () => true], ['phone', 'Phone', (i) => i.on !== 'computer'], ['computer', 'Computer', (i) => i.on !== 'phone']];
const TYPES = { screen: 'Screen', tab: 'Tab', part: 'Part of a screen', step: 'Form step', sheet: 'Sheet', dialog: 'Question', menu: 'Menu', popup: 'Popup', panel: 'Side panel', viewer: 'Full-screen viewer', notice: 'Notice', toolbar: 'Button bar' };
const at = (id) => document.getElementById(id);
const chosen = { kind: 'all', who: 'all', on: 'all', area: 'all', text: '' };
const COPY = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>';
// An address on claude.ai may only end in letters, numbers and dashes.
const hashOf = (id) => id.replace('.', '-');
let showFiles = false;
let shown = [];

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // A page opened from disk, or inside another one, may not use the clipboard directly.
    const box = el('textarea', { value: text });
    (at('big').open ? at('big') : document.body).append(box);
    box.select();
    const done = document.execCommand('copy');
    box.remove();
    return done;
  }
}
function idButton(id) {
  const name = el('span', { textContent: id });
  const button = el('button', { type: 'button', className: 'id', title: 'Copy this id' }, name);
  button.insertAdjacentHTML('beforeend', COPY);
  button.setAttribute('aria-label', `Copy ${id}`);
  button.onclick = async () => {
    name.textContent = (await copy(id)) ? 'Copied' : 'Select and copy it by hand';
    setTimeout(() => (name.textContent = id), 1400);
  };
  return button;
}
const files = (i) => [i.file, ...(i.also ?? [])].map((f) => `ui/src/lib/${f}`);

function card(i) {
  const shot = el('button', { type: 'button', className: 'shot', onclick: () => show(i.id) },
    i.picture ? el('img', { src: i.picture, alt: '', loading: 'lazy', width: 390, height: 844 }) : el('span', { textContent: `No picture: ${i.nopic}` }));
  shot.setAttribute('aria-label', `${i.name}, large`);
  return el('div', { className: 'place' }, shot,
    el('div', {}, el('b', { textContent: i.name }), el('br'), el('small', { textContent: TYPES[i.type] })),
    idButton(i.id),
    showFiles ? el('div', { className: 'files', textContent: files(i)[0] }) : null);
}

const pickFrom = (list, value) => list.find(([v]) => v === value)[2];
function render() {
  const words = chosen.text.toLowerCase().split(/\s+/).filter(Boolean);
  const text = (i) => `${i.id} ${i.name} ${i.for} ${i.area} ${showFiles ? files(i).join(' ') : ''}`.toLowerCase();
  shown = map.items.filter((i) =>
    pickFrom(KINDS, chosen.kind)(i) && pickFrom(PEOPLE, chosen.who)(i) && pickFrom(ON, chosen.on)(i) &&
    (chosen.area === 'all' || i.area === chosen.area) && words.every((w) => text(i).includes(w)));
  at('areas').replaceChildren(...map.areas.flatMap(({ area, about }) => {
    const items = shown.filter((i) => i.area === area);
    if (!items.length) return [];
    return [el('section', { className: 'area' }, el('h3', { textContent: area }), el('p', { className: 'lead', textContent: about }), el('div', { className: 'grid' }, ...items.map(card)))];
  }));
  const some = shown.length < map.items.length;
  at('found').textContent = shown.length ? (some ? `${shown.length} of ${map.items.length} places` : '') : 'Nothing found. Try another word, or fewer filters.';
  at('more-filters').classList.toggle('set', ['kind', 'who', 'on', 'area'].some((k) => chosen[k] !== 'all'));
  for (const chip of document.querySelectorAll('#kinds .chip')) chip.setAttribute('aria-pressed', String(chip.dataset.kind === chosen.kind));
}

const fact = (title, ...body) => (body.filter(Boolean).length ? el('div', {}, el('dt', { textContent: title }), el('dd', {}, ...body)) : null);
const list = (rows) => (rows.length ? el('ul', {}, ...rows.map((row) => el('li', {}, ...row))) : null);

function show(id) {
  const i = byId.get(id);
  if (!i) return;
  const around = shown.some((s) => s.id === id) ? shown : map.items;
  const place = around.findIndex((s) => s.id === id);
  const step = (by, name, path) => {
    const next = around[place + by];
    const button = el('button', { type: 'button', disabled: !next, onclick: () => show(next.id) });
    button.setAttribute('aria-label', name);
    button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
    return button;
  };
  const close = el('button', { type: 'button', onclick: () => at('big').close() });
  close.setAttribute('aria-label', 'Close');
  close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  const live = i.live ?? i.liveNear?.url;
  at('big-body').replaceChildren(el('div', { className: 'big' },
    el('div', { className: 'top' }, step(-1, 'The one before', 'm15 6-6 6 6 6'), step(1, 'The next one', 'm9 6 6 6-6 6'), el('span', { className: 'space' }), close),
    el('div', { className: 'pic' }, i.picture ? el('img', { src: i.picture, alt: `Picture of ${i.name}` }) : el('p', { textContent: `No picture. ${i.nopic}` })),
    el('div', { className: 'facts' },
      el('div', {}, el('h3', { id: 'big-name', textContent: i.name }), el('small', { textContent: `${TYPES[i.type]} · ${i.area}` })),
      el('p', { textContent: i.for }),
      idButton(i.id),
      el('dl', {},
        fact('How you get there', list(i.from.map(([from, how]) => [placeLink(from), `: ${how}`])), i.reach ? el('span', { textContent: i.reach }) : null),
        fact('What it leads to', list(i.leads.map((to) => [placeLink(to)]))),
        fact('Who can see it', el('span', { textContent: `${onlyOut(i) ? 'Only people who are signed out' : WHO[i.who]}.${i.but && !onlyOut(i) ? ` ${i.but}` : ''}` })),
        fact('Where', el('span', { textContent: { both: 'Phone and computer', phone: 'Phone only', computer: 'Computer only' }[i.on] })),
        fact('Address', i.route ? el('span', { textContent: i.route }) : null),
        showFiles ? fact('Files', el('div', { className: 'files' }, ...files(i).map((f) => el('div', { textContent: f })))) : null,
        showFiles && i.data ? fact('Its state', el('div', { className: 'files', textContent: `ui/src/lib/${i.data}` })) : null,
        showFiles && i.tests.length ? fact('Browser tests', el('div', { className: 'files' }, ...i.tests.map((t) => el('div', { textContent: `tests/e2e/${t}.mjs` })))) : null),
      live ? el('a', { className: 'go', href: live, target: '_blank', rel: 'noopener', textContent: i.live ? 'Open the live screen' : `Open the live screen it starts from` }) : null)));
  if (!at('big').open) at('big').showModal();
  at('big').scrollTop = 0;
  // Inside another page the address may be out of reach; the map works without it.
  try {
    history.replaceState(null, '', `#${hashOf(id)}`);
  } catch {}
}

const options = (id, list, key) => {
  at(id).replaceChildren(...list.map(([value, textContent]) => el('option', { value, textContent })));
  at(id).onchange = (e) => ((chosen[key] = e.target.value), render());
};
at('kinds').replaceChildren(...KINDS.map(([kind, textContent]) => {
  const chip = el('button', { type: 'button', className: 'chip', textContent, onclick: () => ((chosen.kind = kind), render()) });
  chip.dataset.kind = kind;
  return chip;
}));
options('who', PEOPLE, 'who');
options('on', ON, 'on');
options('area', [['all', 'All areas'], ...map.areas.map(({ area }) => [area, area])], 'area');
at('search').oninput = (e) => ((chosen.text = e.target.value), render());
at('files').onchange = (e) => ((showFiles = e.target.checked), render());
at('more-filters').onclick = () => {
  at('filters').hidden = !at('filters').hidden;
  at('more-filters').setAttribute('aria-expanded', String(!at('filters').hidden));
};
at('big').addEventListener('click', (e) => e.target === at('big') && at('big').close());
at('big').addEventListener('close', () => {
  try {
    history.replaceState(null, '', location.pathname + location.search);
  } catch {}
});
draw();
pick('home');
render();
const fromHash = () => {
  const item = map.items.find((i) => hashOf(i.id) === location.hash.slice(1).replace('.', '-'));
  if (item) show(item.id);
};
addEventListener('hashchange', fromHash);
fromHash();
