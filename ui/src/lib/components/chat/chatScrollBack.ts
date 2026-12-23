import { tick } from 'svelte';

import type { ChatHistory } from './chatHistory.svelte.ts';

/** Within this many pixels of the top, the page before is read: about a phone's screen. */
const NEAR = 700;

/** Note the message at the top of the screen; the answer puts it back where it was. */
function hold(log: HTMLElement): () => void {
  const top = log.getBoundingClientRect().top;
  const held = [...log.querySelectorAll<HTMLElement>('.chat-message')].find(
    (el) => el.getBoundingClientRect().bottom > top,
  );
  const before = held?.getBoundingClientRect().top;
  // A browser that holds the place itself leaves nothing to move.
  return () => {
    if (held && before !== undefined) log.scrollTop += held.getBoundingClientRect().top - before;
  };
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
    h.hold = () => hold(log);
    while (log.isConnected && h.more && !h.error && log.scrollTop < NEAR) await h.load();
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
