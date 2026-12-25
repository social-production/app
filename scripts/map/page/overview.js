// The drawing of how the parts connect. Runs in the page.
const map = JSON.parse(document.getElementById('data').textContent);
const byId = new Map(map.items.map((i) => [i.id, i]));
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter((c) => c !== null && c !== undefined));
  return node;
};
const svg = (tag, attrs, ...children) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  node.append(...children);
  return node;
};
const placeLink = (id) =>
  el('button', { type: 'button', className: 'link', textContent: byId.get(id).name, onclick: () => show(id) });

const BOX = { w: 108, h: 46, x: 126, y: 84 };
const middle = ({ at }) => [at[0] * BOX.x + BOX.w / 2 + 2, at[1] * BOX.y + BOX.h / 2 + 2];

/** A long name on two lines. */
function label(name) {
  const words = name.split(' ');
  if (name.length < 14 || words.length < 2) return [name];
  let first = words.shift();
  while (words.length > 1 && first.length < name.length / 2 - 1) first += ` ${words.shift()}`;
  return [first, words.join(' ')];
}

function draw() {
  const height = Math.max(...map.nodes.map((n) => n.at[1])) * BOX.y + BOX.h + 4;
  const picture = svg('svg', { viewBox: `0 0 ${2 * BOX.x + BOX.w + 4} ${height}`, role: 'group', 'aria-label': 'The parts of the platform' });
  const where = new Map(map.nodes.map((n) => [n.id, middle(n)]));
  const drawn = new Set();
  for (const [a, b] of map.links) {
    const key = [a, b].sort().join('>');
    if (drawn.has(key)) continue;
    drawn.add(key);
    const [p, q] = [where.get(a), where.get(b)];
    // Bent, so a line between far parts goes round the boxes between them.
    const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
    const far = Math.abs(dx) > BOX.x * 1.5 || Math.abs(dy) > BOX.y * 1.5 ? 0.16 : 0;
    const bend = [(p[0] + q[0]) / 2 - dy * far, (p[1] + q[1]) / 2 + dx * far];
    // Only the main ways show before a part is tapped: all of them together are a tangle.
    const ways = map.links.filter(([x, y]) => [x, y].sort().join('>') === key).reduce((n, l) => n + l[2].length, 0);
    const main = ways > 1 && a !== 'frame' && b !== 'frame';
    picture.append(svg('path', { class: main ? 'line main' : 'line', 'data-ends': `${a} ${b}`, d: `M${p}Q${bend} ${q}` }));
  }
  for (const node of map.nodes) {
    const [x, y] = middle(node);
    const lines = label(node.name);
    const g = svg('g', { class: 'node', 'data-id': node.id, tabindex: 0, role: 'button', 'aria-pressed': 'false', 'aria-label': node.name },
      svg('rect', { x: x - BOX.w / 2, y: y - BOX.h / 2, width: BOX.w, height: BOX.h, rx: 14 }),
      ...lines.map((text, i) => {
        const line = svg('text', { x, y: y + 4.5 + (i - (lines.length - 1) / 2) * 15 });
        line.textContent = text;
        return line;
      }));
    g.addEventListener('click', () => pick(node.id));
    g.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      pick(node.id);
    });
    picture.append(g);
  }
  document.getElementById('drawing').replaceChildren(picture);
}

function pick(id) {
  const nameOf = (n) => map.nodes.find((node) => node.id === n).name;
  const near = new Set();
  for (const line of document.querySelectorAll('#drawing .line')) {
    const ends = line.dataset.ends.split(' ');
    line.classList.toggle('on', ends.includes(id));
    if (ends.includes(id)) for (const end of ends) near.add(end);
  }
  for (const node of document.querySelectorAll('#drawing .node')) {
    node.classList.toggle('on', node.dataset.id === id);
    node.classList.toggle('near', near.has(node.dataset.id));
    node.setAttribute('aria-pressed', String(node.dataset.id === id));
  }
  const list = (title, all, other) => {
    const out = [];
    for (const link of [...all].sort((x, y) => (x[other] === 'frame') - (y[other] === 'frame'))) {
      out.push(el('h4', { textContent: `${title} ${nameOf(link[other])}` }));
      out.push(el('ul', {}, ...link[2].map(([start, how, to]) =>
        el('li', {}, placeLink(to), el('small', { textContent: `${byId.get(start).name}: ${how}` })))));
    }
    return out;
  };
  document.getElementById('ways').replaceChildren(
    el('h3', { textContent: nameOf(id) }),
    ...list('Leads to', map.links.filter((l) => l[0] === id), 1),
    ...list('Reached from', map.links.filter((l) => l[1] === id), 0),
  );
  document.getElementById('ways').scrollTop = 0;
}
