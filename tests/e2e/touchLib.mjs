// A phone with real touches (the browser's own touch input), for the pull-to-reload tests.
import { browser, errors } from "./lib.mjs";

export async function phone(width, viewport = { width, height: 800 }) {
  const context = await browser.newContext({
    viewport,
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  const cdp = await context.newCDPSession(page);
  const touch = (type, points) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: points.map(([x, y], id) => ({ x, y, id })),
    });
  /** One finger from a point, by steps; `held` runs before it lets go. */
  async function drag([x, y], [dx, dy], held) {
    await touch("touchStart", [[x, y]]);
    for (let i = 1; i <= 12; i++) {
      await touch("touchMove", [[x + (dx * i) / 12, y + (dy * i) / 12]]);
      await page.waitForTimeout(16);
    }
    await held?.();
    await touch("touchEnd", []);
  }
  return { page, touch, drag };
}

export const disc = (page) => page.locator(".pull-disc");
export const busy = (page) => page.locator(".pull-disc.busy");

/** Where the page itself is under the finger, not a strip that moves sideways; null for nowhere. */
export const pullPoint = (page) =>
  page.evaluate(() => {
    const main = document.querySelector(".main-frame").getBoundingClientRect();
    const sideways = (el) => {
      for (; el && el !== document.body; el = el.parentElement)
        if (
          el.matches("input, textarea, select, [data-own-swipe]") ||
          (el.scrollWidth > el.clientWidth + 1 &&
            /auto|scroll/.test(getComputedStyle(el).overflowX))
        )
          return true;
      return false;
    };
    for (let y = Math.max(60, main.top + 6); y < 420; y += 10)
      for (const x of [innerWidth / 2, 14]) {
        const el = document.elementFromPoint(x, y);
        if (el?.closest(".main-content") && !sideways(el)) return [x, y];
      }
    return null;
  });

/** Looks at the page in every frame until the returned function is called, which says whether the
 * loading animation showed, how little text was ever on it, and each different text it had. */
export async function watchPage(page) {
  await page.evaluate(() => {
    const seen = (window.pullSeen = { loading: 0, least: 1, texts: [] });
    // How long ago something was changes by itself.
    const words = () =>
      document
        .querySelector(".main-content")
        .innerText.replace(/\b\d+ ?(s|m|min|h)\b( ago)?|\b(just )?now\b/gi, "")
        .replace(/\s+/g, " ");
    const before = words().length;
    const look = () => {
      if (window.pullSeen !== seen) return;
      const text = words();
      seen.least = Math.min(seen.least, text.length / before);
      if (seen.texts.at(-1) !== text) seen.texts.push(text);
      if (
        document.querySelector(
          ".page-gate.closed, .main-content .loading-mark, .loading-mark.page",
        )
      )
        seen.loading++;
      requestAnimationFrame(look);
    };
    look();
  });
  return () =>
    page.evaluate(() => {
      const seen = window.pullSeen;
      window.pullSeen = null;
      return seen;
    });
}
