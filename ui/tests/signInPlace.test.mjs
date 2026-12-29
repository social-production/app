// Back after signing in, tabs and sheets are opened again by pressing the button that opened them
// (ADR 0204, stores/signInPlace.ts). It must never press anything that does something by itself.
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { setImmediate } from 'node:timers';

const root = new URL('../src/', import.meta.url).pathname.replaceAll('%20', ' ');
const tick = () => new Promise((done) => setImmediate(done));

/** A page of buttons, enough of one for signInPlace.ts. */
class El {
  constructor(attrs, words = '', list = '') {
    Object.assign(this, { attrs, textContent: words, list, presses: 0 });
  }
  getAttribute = (name) => this.attrs[name] ?? null;
  closest = (what) =>
    what.includes('tablist')
      ? { getAttribute: () => this.list }
      : what.startsWith('button')
        ? this
        : null;
  matches = () => this.attrs['aria-selected'] === 'true';
  click = () => void this.presses++;
}
const kept = new Map();
let page = [];
Object.assign(globalThis, {
  Element: El,
  CSS: { escape: (s) => s },
  location: { pathname: '/projects/x', search: '', hash: '' },
  sessionStorage: {
    getItem: (k) => kept.get(k) ?? null,
    setItem: (k, v) => kept.set(k, v),
    removeItem: (k) => kept.delete(k),
  },
  scrollY: 0,
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
  document: {
    querySelector: (sel) => {
      const what = /data-opens="(.*)"/.exec(sel)?.[1];
      return what ? (page.find((el) => el.attrs['data-opens'] === what) ?? null) : null;
    },
    querySelectorAll: (sel) =>
      page.filter(
        (el) =>
          el.attrs.role === 'tab' &&
          (!sel.includes('selected') || el.attrs['aria-selected'] === 'true'),
      ),
  },
});
globalThis.window = globalThis;
const place = await import('../src/lib/stores/signInPlace.ts');

const tab = (words, on = false, list = 'Sections') =>
  new El({ role: 'tab', 'aria-selected': String(on) }, words, list);
const opener = (what, words) => new El({ 'data-opens': what }, words);
const button = (words) => new El({}, words);
/** Someone signed out presses these in turn; each `opener` opens a sheet, then they are asked. */
function pressThenAsk(...els) {
  const closes = els.map((el) => {
    place.notePress({ target: el });
    return place.noteSheet();
  });
  place.keepPlace();
  for (const close of closes) close();
}

test('the tab and the sheet open again, and what they pressed is not pressed for them', async () => {
  page = [tab('Details', true), tab('Commons 3')];
  page[0].attrs['aria-selected'] = 'false';
  page[1].attrs['aria-selected'] = 'true';
  const thing = opener('thing-1', 'Ladder Free');
  pressThenAsk(thing, button('Borrow'));
  const [borrow, commons, ladder] = [
    button('Borrow'),
    tab('Commons 4'),
    opener('thing-1', 'Ladder Booked'),
  ];
  page = [tab('Details', true), commons, borrow, ladder];
  await place.returnToPlace();
  assert.deepEqual(
    [commons, ladder, borrow].map((el) => el.presses),
    [1, 1, 0],
  );
});

test('Yes, Join, Send, Borrow and Delete are never pressed, whatever the page shows then', async () => {
  for (const words of ['Yes', 'No', 'Join', 'Send', 'Borrow', 'Delete', 'Support 2']) {
    page = [tab('History', true)];
    pressThenAsk(button(words));
    const same = [button(words), button(words), tab(words, false, 'Other')];
    page = [tab('History', true), ...same];
    await place.returnToPlace();
    await tick();
    assert.deepEqual(
      same.map((el) => el.presses),
      [0, 0, 0],
      words,
    );
  }
});

test('the thing is gone and an action has its words now: nothing is pressed', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  page = [];
  pressThenAsk(opener('asked-9', 'Vote'));
  const others = [button('Vote'), opener('asked-10', 'Vote'), tab('Vote')];
  page = others;
  const done = place.returnToPlace();
  for (let i = 0; i < 120; i++) {
    t.mock.timers.tick(150);
    await tick();
  }
  await done;
  assert.deepEqual(
    others.map((el) => el.presses),
    [0, 0, 0],
  );
});

// Whoever marks another button has to look here: it may only open a sheet or a panel.
const OPENS = {
  'components/activities/ActivityCard.svelte': '() => (p.onSelect ? p.onSelect() : (open = true))', // not marked with onSelect
  'components/assets/RequestRows.svelte': '() => onAsked(r)',
  'components/assets/ThingRows.svelte': '() => onOpen(a.id)',
  'components/governance/DecisionHistoryCard.svelte': 'open',
  'components/shell/LeftRail.svelte': "() => onDiscover?.('')",
  'features/projects/scopes/ScopeHeader.svelte': ['() => (boardOpen = !boardOpen)', 'onVotes'],
};

test('only buttons that open something are marked', () => {
  const found = {};
  for (const file of globSync('lib/**/*.svelte', { cwd: root })) {
    const text = readFileSync(root + file, 'utf8');
    const marked = [...text.matchAll(/data-opens=[^]*?onclick=\{([^]*?)\}\s*(?=>|\n)/g)].map(
      (m) => m[1],
    );
    if (marked.length) found[file.slice(4)] = marked.length === 1 ? marked[0] : marked;
  }
  assert.deepEqual(found, OPENS);
});
