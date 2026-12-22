import { tick } from 'svelte';

import type { ChatHistory } from './chatHistory.svelte.ts';

/** Within this many pixels of the top, the page before is read: about a phone's screen. */
const NEAR = 700;

/** Read one page further back, leaving what the reader is looking at where it is. */
async function back(log: HTMLElement, history: ChatHistory): Promise<void> {
  const held = [...log.querySelectorAll<HTMLElement>('.chat-message')].find(
    (el) => el.getBoundingClientRect().bottom > log.getBoundingClientRect().top,
  );
  await history.load();
  const before = held?.getBoundingClientRect().top;
  await tick();
  // Browsers that hold the place themselves leave nothing to move.
  if (held && before !== undefined) log.scrollTop += held.getBoundingClientRect().top - before;
}

/** Scrolling up a chat reads further back, page after page, to its first message (ADR 0171). */
export function scrollBack(
  log: HTMLElement,
  history: () => ChatHistory | undefined,
): { destroy: () => void } {
  let busy = false;
  const check = async (): Promise<void> => {
    const h = history();
    if (busy || !h) return;
    busy = true;
    while (log.isConnected && h.more && !h.error && log.scrollTop < NEAR) await back(log, h);
    busy = false;
  };
  const scrolled = (): void => void check();
  log.addEventListener('scroll', scrolled, { passive: true });
  return { destroy: () => log.removeEventListener('scroll', scrolled) };
}

/** Read back until message `id` is on the page; its element, or undefined when it never is. */
export async function reach(
  id: string,
  element: (id: string) => HTMLElement | undefined,
  history: ChatHistory | undefined,
): Promise<HTMLElement | undefined> {
  while (!element(id) && history?.more && !history.error) {
    if (history.loading) await new Promise((done) => setTimeout(done, 100));
    else await history.load();
    await tick();
  }
  return element(id);
}
