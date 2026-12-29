import { isReadAhead, readAhead, type PageKind } from '#lib/services/readAhead.ts';

/** Cards on one screen whose pages are read ahead: each is about seven reads on the server. */
const CARDS = 3;
/** The list has stood still this long. */
const STILL_MS = 1_200;
const PAGE = /^\/(projects|events|posts|threads)\/([^/]+)$/;

/** The page a link in the open page leads to, unless it is this one. */
function pageOf(link: Element | null | undefined): [PageKind, string] | null {
  const path = link instanceof HTMLAnchorElement ? new URL(link.href).pathname : '';
  const [, kind, id] = PAGE.exec(path) ?? [];
  return kind && id && path !== location.pathname ? [kind as PageKind, id] : null;
}

function onScreen(): [PageKind, string][] {
  const found = new Map<string, [PageKind, string]>();
  for (const link of document.querySelectorAll('main a[href]')) {
    const page = pageOf(link);
    if (!page || found.has(page[1])) continue;
    const { top, bottom, height } = link.getBoundingClientRect();
    if (height > 0 && bottom > 0 && top < innerHeight) found.set(page[1], page);
    if (found.size === CARDS) break;
  }
  return [...found.values()];
}

/**
 * Once a list stands still, the pages behind the cards on screen are read one at a time, in the
 * background; the one under a finger or the mouse at once (ADR 0205). Returns the cleanup.
 */
export function startReadAhead(): () => void {
  const saving = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running = false;
  const look = async (): Promise<void> => {
    if (running || document.visibilityState !== 'visible') return;
    running = true;
    for (let next = first(); next; next = first()) await readAhead(...next);
    running = false;
  };
  const first = () => onScreen().find(([, id]) => !isReadAhead(id));
  const later = (): void => {
    clearTimeout(timer);
    timer = setTimeout(() => void look(), STILL_MS);
  };
  const touched = (e: Event): void => {
    if (e instanceof PointerEvent && e.type === 'pointerover' && e.pointerType !== 'mouse') return;
    const page = pageOf(e.target instanceof Element ? e.target.closest('a[href]') : null);
    if (page) void readAhead(...page, true);
  };
  if (!saving) {
    later();
    addEventListener('scroll', later, { passive: true, capture: true });
  }
  addEventListener('pointerdown', touched, { passive: true });
  addEventListener('pointerover', touched, { passive: true });
  return () => {
    clearTimeout(timer);
    removeEventListener('scroll', later, { capture: true });
    removeEventListener('pointerdown', touched);
    removeEventListener('pointerover', touched);
  };
}
