// The percentage stays in the middle of a project's bar when back buttons are off (owner, 27 Dec
// 2026, "Toolbar Centring", A): Join takes Back's space and shows its word. Run by ../oddities.mjs.
import assert from 'node:assert/strict';

export default (test, { show }) => {
  const measure = (page, back) =>
    page.evaluate((b) => {
      document.documentElement.dataset.backButtons = b;
      const box = (q) => document.querySelector(q)?.getBoundingClientRect();
      const [bar, chip, word] = ['.dock-capsule', '.dock-chip', '.dock-word'].map(box);
      const cells = [...document.querySelectorAll('.dock-capsule > *, .dock-capsule .share-button')].map((e) => e.getBoundingClientRect()).filter((r) => r.width);
      const text = document.querySelector('.dock-word');
      return {
        // Of the screen, not of the bar: on a narrow phone the bar itself once stuck out to the right.
        off: Math.abs(chip.x + chip.width / 2 - document.documentElement.clientWidth / 2),
        word: getComputedStyle(text).fontSize === '0px' ? '' : text.innerText,
        cut: text.scrollWidth > Math.ceil(word.width),
        inside: cells.every((r) => r.left >= bar.left && r.right <= bar.right),
        fits: bar.left >= 0 && bar.right <= document.documentElement.clientWidth,
        page: document.documentElement.scrollWidth <= innerWidth,
      };
    }, back);

  for (const [state, word] of [['joined', 'Joined'], ['not joined', 'Join'], ['signed out', 'Join']])
    for (const width of [360, 390, 1280])
      test(`centred: the percentage, ${state}, ${width} wide`, async (page) => {
        await page.setViewportSize({ width, height: 800 });
        await show(page, 'project-bar', state);
        await page.locator('.dock-chip').waitFor({ timeout: 3000 });
        for (const back of ['on', 'off']) {
          const { off, ...rest } = await measure(page, back);
          assert.ok(off <= 1.5, `back ${back}: ${off}px off the middle`);
          assert.deepEqual(rest, { word: back === 'off' ? word : '', cut: false, inside: true, fits: true, page: true });
          if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${state}-${width}-${back}.png`, clip: { x: 0, y: 620, width, height: 180 } });
        }
      });
};
