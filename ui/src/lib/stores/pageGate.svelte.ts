/**
 * Whether the page on screen may show (ADR 0205; owner, 28 Dec 2026: "the whole page should load
 * before anything displays"). It opens closed, under the loading animation, and shows once
 * nothing more is being read, no part of it says it is loading, and its first pictures are drawn;
 * after 20 s it shows without what is still missing.
 */
import { onIndexWait } from '#lib/holo/feed.ts';
import { startPage, type Opening } from '#lib/holo/pageReads.ts';

import { checkPage } from './returns.ts';

export const LONGEST_MS = 20_000;
/** How long the page may be busy with you before a newer version waits for its next opening. */
const TRIES = 40;

export class PageGate {
  /** Openings are counted, not compared by address: back to the page on screen before the next one
   * has shown is an opening too, of a page whose parts are made anew. */
  #shown = $state(0);
  #at = $state(0);
  readonly closed = $derived(this.#shown !== this.#at);
  #opening: Opening | undefined;
  /** Parts that say they are loading (`Loading.svelte`). */
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- bookkeeping, never rendered
  #holds = new Set<object>();
  #after: (() => void)[] = [];
  #longest: ReturnType<typeof setTimeout> | undefined;
  #serverStarting = false;

  /** Resolves when the pictures of the first screenful are drawn. */
  drawn: () => Promise<void> = () => Promise.resolve();

  constructor(private readonly tab = false) {
    onIndexWait((waiting) => (this.#serverStarting = waiting));
  }

  /** A page opens. `waits` is false for one that shows as it is. */
  open(waits = true): void {
    const at = ++this.#at;
    clearTimeout(this.#longest);
    this.#opening = startPage(() => void this.#look(at), this.tab);
    if (!waits) return this.#show(at);
    this.#longest = setTimeout(() => this.#late(at), LONGEST_MS);
  }

  /** What was opening is gone, or out of sight again. */
  leave(): void {
    if (!this.closed) return;
    clearTimeout(this.#longest);
    this.#shown = this.#at;
    this.#opening?.left();
  }

  /** A part of the page is loading until the returned function runs. */
  hold = (): (() => void) => {
    const one = {};
    this.#holds.add(one);
    return () => {
      this.#holds.delete(one);
      void this.#look(this.#at);
    };
  };

  /** Run `task` once the page is whole: what isn't on it must not slow it down. It runs after 20 s
   * at the latest, also for somebody who moves on from page to page. Returns how to call it off. */
  whenWhole = (task: () => void): (() => void) => {
    let done = false;
    const once = (): void => {
      if (done) return;
      cancel();
      task();
    };
    const latest = setTimeout(once, LONGEST_MS);
    const cancel = (): void => {
      done = true;
      clearTimeout(latest);
      this.#after = this.#after.filter((t) => t !== once);
    };
    if (this.closed) this.#after.push(once);
    else once();
    return cancel;
  };

  /** Start a background loop `after` ms from when the page is whole, so they don't all start at
   * the moment of the first tap. Returns the cleanup. */
  spread = (after: number, loop: () => () => void): (() => void) => {
    let stop: (() => void) | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const cancel = this.whenWhole(() => (timer = setTimeout(() => (stop = loop()), after)));
    return () => {
      cancel();
      clearTimeout(timer);
      stop?.();
    };
  };

  async #look(at: number): Promise<void> {
    const waits = (): boolean =>
      at !== this.#at || !this.closed || this.#holds.size > 0 || !this.#opening?.still();
    if (waits()) return;
    await this.drawn();
    if (!waits()) this.#show(at);
  }

  #late(at: number): void {
    if (at !== this.#at || !this.closed) return;
    // A server that has just started says so and takes minutes; the page keeps waiting.
    if (this.#serverStarting) this.#longest = setTimeout(() => this.#late(at), 1_000);
    else this.#show(at);
  }

  #show(at: number): void {
    clearTimeout(this.#longest);
    this.#shown = at;
    this.#opening?.shown();
    const after = this.#after;
    this.#after = [];
    for (const task of after) task();
    void this.#opening?.check().then((changed) => {
      if (changed) this.#renew(at, TRIES);
    });
  }

  /** The page looks again, all its answers being here: it changes in one go, but not under a
   * finger or while something is being written. */
  #renew(at: number, tries: number): void {
    if (at !== this.#at || this.closed || tries === 0) return;
    if (inUse()) return void setTimeout(() => this.#renew(at, tries - 1), 100);
    checkPage();
  }
}

/** The page in the shell. A tab in it has a gate of its own (`TabGate.svelte`). */
export const pageGate = new PageGate();

let touching = false;
if (typeof window !== 'undefined') {
  const on = (is: boolean) => () => (touching = is);
  addEventListener('pointerdown', on(true), { passive: true, capture: true });
  for (const end of ['pointerup', 'pointercancel'] as const)
    addEventListener(end, on(false), { passive: true, capture: true });
}

/** Somebody has a finger on the page, or is writing: it must not change under them. */
export function inUse(): boolean {
  const el = document.activeElement;
  const field = el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement;
  return touching || (field && el.value.length > 0);
}
