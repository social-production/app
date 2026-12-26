// The rules for the buttons of every sheet, wizard and form (ADR 0192), measured on the screen.
// Runs inside the page; `ends` says this one destroys or ends something, so it may be red.
// `bar`: a screen whose bottom bar floats over what scrolls by design (a chat, a page's comments).
export function wrongButtons({ ends, popup, root, bar }) {
  const { back, cancel, close, go } = window.words;
  const wrong = [];
  const rtl = document.documentElement.dir === 'rtl';
  const words = (el) => el.textContent.replace(/\s+/g, ' ').trim();
  const box = (el) => el.getBoundingClientRect();
  const seen = (el) => el.checkVisibility({ visibilityProperty: true }) && box(el).width > 0;
  const layers = [...document.querySelectorAll('[role=dialog], [role=alertdialog], [role=menu]')].filter(seen);
  // `root`: a form that is a page of its own, not a popup.
  const own = !layers.length && root ? document.querySelector(root) : null;
  const layer = layers.at(-1) ?? own ?? document.getElementById('stage');
  // A small question (Are you sure? How much?) has two answers instead of a ×.
  const dialog = layers.at(-1)?.matches('[role=dialog]:not(.confirm-card)') ? layer : own;
  // Choices, tabs, menus, a photo's strip and the ways to share aren't the sheet's buttons.
  const choice = '.members-back, .photo-strip *, .photo-step, .share-actions *, .member-row *, [role=radio], [role=tab], [role=switch], [role=menuitem], [role=radiogroup] *, [role=group]:not(.answers) *';
  // Not what is scrolled away under the footer.
  const onTop = (el) => {
    const { left, right, top, bottom } = box(el);
    const hit = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
    return !hit || el.contains(hit) || hit.contains(el);
  };
  const all = [...layer.querySelectorAll('button, a[href]')].filter((el) => seen(el) && !el.matches(choice) && onTop(el));
  const exitNames = [close, window.words.photo, ...(root || layer.matches('.cropper') ? [cancel] : [])];
  const isExit = (el) => ['×', ''].includes(words(el)) && exitNames.includes(el.getAttribute('aria-label'));
  const exits = all.filter(isExit);
  const sameRow = (a, b) => {
    const [p, q] = [box(a), box(b)];
    return Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > Math.min(p.height, q.height) / 2;
  };
  const name = (el) => `"${words(el) || el.getAttribute('aria-label') || el.className}"`;

  /** A word that starts on one line and ends on the next (Chinese may break anywhere). */
  const splitWord = (el) => {
    if (document.documentElement.lang.startsWith('zh')) return null;
    const text = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node = text.nextNode(); node; node = text.nextNode())
      for (const { 0: word, index } of node.data.matchAll(/[\p{L}\p{M}]{3,}/gu)) {
        const range = document.createRange();
        range.setStart(node, index);
        range.setEnd(node, index + word.length);
        if (new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size > 1) return word;
      }
    return null;
  };

  // A button over the heading hides it.
  const heading = layer.querySelector('h2');
  for (const el of all.filter((b) => heading && b.closest('header') && !b.contains(heading))) {
    const copy = heading.parentElement;
    for (const line of [...copy.children].filter((c) => seen(c) && !c.matches('button'))) {
      const range = document.createRange();
      range.selectNodeContents(line);
      for (const r of range.getClientRects()) {
        const b = box(el);
        if (r.width && Math.min(b.right, r.right) - Math.max(b.left, r.left) > 2 && Math.min(b.bottom, r.bottom) - Math.max(b.top, r.top) > 4) {
          wrong.push(`${name(el)} covers the heading`);
          break;
        }
      }
    }
  }

  if (dialog && popup) {
    if (exits.length !== 1) wrong.push(`${exits.length} × buttons`);
    for (const x of exits) {
      const [p, d] = [box(x), box(dialog)];
      if (p.top - d.top > 90) wrong.push('the × is not at the top');
      const start = rtl ? d.right - p.right : p.left - d.left;
      const end = rtl ? p.left - d.left : d.right - p.right;
      if (innerWidth <= 1080 ? start > 40 : end > 60) wrong.push(`the × is on the wrong side (${Math.round(start)} px from the start, ${Math.round(end)} px from the end)`);
    }
    if (all.some((el) => words(el) === cancel)) wrong.push('Cancel beside a ×');
  }
  if (all.some((el) => words(el) === go)) wrong.push('a button says Continue');

  // A button that floats over a scrolling page needs something solid behind it.
  const floating = (el) => {
    for (let at = el; at && at !== layer && at !== document.body; at = at.parentElement) {
      const { position, backgroundColor, backgroundImage } = getComputedStyle(at);
      if (position === 'fixed' || position === 'sticky') return at !== el && backgroundImage === 'none' && /, 0\)|transparent/.test(backgroundColor);
    }
    return false;
  };
  if (!bar) for (const el of all.filter(floating)) wrong.push(`${name(el)} floats over the text`);

  // The rows of buttons: every footer, and whatever sits lowest on the sheet.
  const rows = [...layer.querySelectorAll('footer, .sheet-actions, .steps, .confirm-actions, .answers, [class*="actions"]')]
    .filter(seen)
    .map((row) => all.filter((el) => row.contains(el)));
  if (all.length) {
    const lowest = all.reduce((a, b) => (box(b).bottom > box(a).bottom ? b : a));
    if (dialog && !lowest.closest('.overlay-body, .wizard-body')) rows.push(all.filter((el) => el === lowest || sameRow(el, lowest)));
  }
  const told = new Set();
  const tell = (what) => told.has(what) || (told.add(what), wrong.push(what));
  for (const row of rows) {
    for (const first of row) {
      const line = row.filter((el) => el === first || sameRow(el, first)).sort((a, b) => box(a).left - box(b).left);
      if (line[0] !== first) continue;
      if (line.length > 2) tell(`${line.length} buttons in a row: ${line.map(name).join(', ')}`);
      if (line.length > 1 && line.some((el) => isExit(el) || words(el) === close) && !line.some((el) => el.closest('header')))
        tell(`a × or Close beside other buttons: ${line.map(name).join(', ')}`);
      line.slice(1).forEach((el, i) => {
        const gap = box(el).left - box(line[i]).right;
        if (gap < 6) tell(`${name(line[i])} and ${name(el)} touch (${Math.round(gap)} px)`);
      });
      const at = line.findIndex((el) => el.matches('.step-back') || words(el) === back);
      if (at >= 0 && at !== (rtl ? line.length - 1 : 0)) tell('Back is not first');
    }
    for (const el of row) {
      const p = box(el);
      if (p.left < 0 || p.right > innerWidth + 0.5) tell(`${name(el)} runs off the side`);
      if (el.scrollWidth > el.clientWidth + 1) tell(`${name(el)} is cut off`);
      if (splitWord(el)) tell(`${name(el)} breaks "${splitWord(el)}" in two`);
      if (!words(el) && !isExit(el)) tell(`${name(el)} has no words`);
      if (el.closest('footer') && p.bottom > innerHeight + 0.5) tell(`${name(el)} is below the screen`);
      const style = getComputedStyle(el);
      const red = (c) => {
        const [r, g, b] = (c.match(/[\d.]+/g) ?? []).map(Number);
        return r > 150 && r > g * 1.7 && r > b * 1.5;
      };
      if (!ends && !el.disabled && (red(style.backgroundColor) || red(style.color))) tell(`${name(el)} is red but ends nothing`);
    }
  }
  return wrong;
}
