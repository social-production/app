import { getContext, setContext } from 'svelte';

/** Says a part of the page is loading, until the returned function runs: the page (or the tab)
 * it is on doesn't show before then (ADR 0205). */
export type Hold = () => () => void;

/** What decides when a tab of the page shows (stores/pageGate.svelte.ts). */
export interface TabGate {
  readonly closed: boolean;
  hold: Hold;
  drawn: () => Promise<void>;
  open: () => void;
  leave: () => void;
}

/** The page around a component: whether it is out of sight still, and a gate for a tab of it. */
export interface PageAround {
  closed: () => boolean;
  tab: () => TabGate;
}

const HOLD = Symbol('page-hold');
const PAGE = Symbol('page-around');

export const providePageHold = (hold: Hold): void => void setContext(HOLD, hold);
export const pageHold = (): Hold => getContext<Hold | undefined>(HOLD) ?? (() => () => undefined);

export const providePageAround = (page: PageAround): void => void setContext(PAGE, page);
export const pageAround = (): PageAround | undefined => getContext<PageAround | undefined>(PAGE);

/** The pictures inside `root` that are on screen are drawn. */
export async function picturesDrawn(root: Element | undefined): Promise<void> {
  const drawn = new Set<HTMLImageElement>();
  for (;;) {
    const next = [...(root?.querySelectorAll('img') ?? [])].filter((img) => {
      if (drawn.has(img)) return false;
      const { top, bottom, width, height } = img.getBoundingClientRect();
      return width > 0 && height > 0 && bottom > 0 && top < innerHeight;
    });
    if (next.length === 0) return;
    next.forEach((img) => drawn.add(img));
    await Promise.all(next.map((img) => img.decode().catch(() => undefined)));
  }
}
