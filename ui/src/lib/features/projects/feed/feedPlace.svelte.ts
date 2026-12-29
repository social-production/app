/**
 * Feeds that load in one go and remember your place (owner, 2026-12-17: profiles, channels and
 * communities "load and then reload content", and Back should return "to the same position on
 * the feed, just like it works for main feed"). Shared by the home feed, profiles, channels and
 * communities.
 *
 * - `FeedPlace`: leaving a feed keeps how far down you were and the card you tapped, with how
 *   far down the screen it was; coming back within a few minutes puts that card in the same spot.
 * - `keptFeed`: the loaded feed itself, reused when you come back to it, so Back shows the same
 *   cards at once instead of loading again.
 * - `photoGate`: cards show in order up to the first one whose photos are still loading, so a
 *   card never paints its text first and its photo a moment later.
 */
import { untrack } from 'svelte';
import { beforeNavigate } from '$app/navigation';
import { SvelteSet } from 'svelte/reactivity';

import {
  PHOTO_MODES,
  postPhotoSource,
  readyPosts,
  warmPostPhotos,
} from '#lib/components/cards/postPhotoSource.ts';

import { askForPictures } from '#lib/services/pictures.ts';
import { pageGate } from '#lib/stores/pageGate.svelte.ts';

import type { ProjectCard } from '#lib/domain/projects.ts';

import { feedColumns } from './feedColumns.svelte.ts';

/** How long a kept place and feed are worth coming back to. */
const FRESH_MS = 5 * 60 * 1000;
/** Tries (100 ms apart) to find the opened card while the feed fills in. */
const TRIES = 20;
/** How long the opened card is held in place while the page above it settles. */
const HOLD_MS = 4000;

export interface Place {
  y: number;
  card: string | null;
  offset: number;
}

// Plain maps on purpose: nothing renders from them.
// eslint-disable-next-line svelte/prefer-svelte-reactivity
const places = new Map<string, Place & { at: number }>();
// eslint-disable-next-line svelte/prefer-svelte-reactivity
const feeds = new Map<string, { value: unknown; at: number }>();

/** The feed kept under `key` when coming back to it (`back`), else a new one from `make`. */
export function keptFeed<T>(
  key: string,
  back: boolean,
  make: () => T,
): { value: T; kept: boolean } {
  const was = feeds.get(key);
  if (back && was && Date.now() - was.at < FRESH_MS) return { value: was.value as T, kept: true };
  const value = make();
  feeds.set(key, { value, at: Date.now() });
  return { value, kept: false };
}

/** Where you were on one feed. Make it while the component starts (it uses `beforeNavigate`). */
export class FeedPlace {
  stack = $state<HTMLElement>();
  #opened: string | null = null;
  #offset = 0;
  #moved = false;

  constructor(
    private readonly key: () => string,
    private readonly keys: () => string[],
  ) {
    feedColumns(
      () => this.stack,
      () => this.keys().length,
    );
    beforeNavigate(() => {
      const key = this.key();
      places.set(key, { y: scrollY, card: this.#opened, offset: this.#offset, at: Date.now() });
      const kept = feeds.get(key);
      if (kept) kept.at = Date.now();
    });
  }

  /** The place left on this feed, once, if you come back soon after. */
  take(): Place | null {
    const key = this.key();
    const was = places.get(key);
    places.delete(key);
    if (!was || Date.now() - was.at > FRESH_MS) return null;
    return { y: was.y, card: was.card, offset: was.offset };
  }

  /** On the stack's click (capture): the card you tapped and where it was on screen. */
  noteOpened = (event: MouseEvent): void => {
    const stack = this.stack;
    let el = event.target instanceof Element ? event.target : null;
    while (el && el.parentElement !== stack) el = el.parentElement;
    const at = el && stack ? Array.prototype.indexOf.call(stack.children, el) : -1;
    this.#opened = this.keys()[at] ?? null;
    this.#offset = el ? el.getBoundingClientRect().top : 0;
  };

  /** Back on the feed: the card you opened where it was on screen, else where you were. Cards
   * still loading are tried again for a moment, until you scroll yourself. */
  returnTo(back: Place, tries = TRIES): void {
    if (tries === TRIES) {
      this.#moved = false;
      const moved = (): void => void (this.#moved = true);
      for (const event of ['wheel', 'touchstart', 'keydown'] as const)
        addEventListener(event, moved, { once: true, passive: true });
    }
    if (this.#moved) return;
    const at = back.card ? this.keys().indexOf(back.card) : -1;
    const card = at >= 0 ? this.stack?.children[at] : undefined;
    const tall = document.documentElement.scrollHeight - innerHeight >= back.y;
    if (!card && tries > 0 && (back.card || !tall))
      return void setTimeout(() => this.returnTo(back, tries - 1), 100);
    if (!card) return void scrollTo({ top: back.y });
    this.#hold(card, back.offset);
  }

  /** Puts `card` `offset` px down the screen, and again whenever the page above it changes
   * height (a header or picture still loading) for a few seconds, until you scroll yourself. */
  #hold(card: Element, offset: number): void {
    const place = (): void => {
      if (this.#moved) return;
      const y = card.getBoundingClientRect().top + scrollY;
      scrollTo({ top: Math.max(0, y - offset) });
    };
    place();
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(place);
    watch.observe(document.body);
    setTimeout(() => watch.disconnect(), HOLD_MS);
  }
}

/** What a row's photos are kept under: a post's, thread's or request's id, or `space/message`
 * for a comment row that has photos (ADR 0151); null for rows without photos. */
export function photoPost(row: unknown): string | null {
  const comment = (
    row as { comment?: { photos?: boolean; message: string; space: { id: string } } }
  )?.comment;
  if (comment) return comment.photos ? `${comment.space.id}/${comment.message}` : null;
  const card = (row as { card?: { id: string; mode: string } } | null)?.card ?? row;
  const c = card as { id?: unknown; mode?: unknown } | null;
  return c && typeof c.id === 'string' && typeof c.mode === 'string' && PHOTO_MODES.has(c.mode)
    ? c.id
    : null;
}

/** Gets the photos of `rows` ready, so they show whole when they come in ("New posts"). Call it
 * while the component starts. */
export function photoWarmer(): (rows: unknown[]) => Promise<void> {
  const photos = postPhotoSource();
  return async (rows) => {
    const posts = rows.map(photoPost).filter((p): p is string => p !== null);
    if (posts.length > 0) await warmPostPhotos(photos, posts);
  };
}

/** Enough cards to fill the first screen: a phone's column, or a computer's columns. */
const firstScreen = (): number => (innerWidth > 1080 ? 12 : 6);

/** Holds `rows` back from the first card whose photos are still loading. Call it while the
 * component starts. While its page is still out of sight (ADR 0205) only the first screenful is
 * asked for, so that shows sooner; the rest follows below it. `warmPostPhotos` gives up after
 * 20 s, so a lost photo can't hold it forever. `atOnce`: a feed you come back to, all of it. */
export function photoGate<T>(
  all: () => T[],
  atOnce: () => boolean = () => false,
): { readonly rows: T[] } {
  // Photos this page already loaded count as warm, so a feed you come back to shows at once.
  const warmed = new SvelteSet<string>(readyPosts);
  const photos = postPhotoSource();
  // The first rows show together, all at once (owner, 2026-12-17: a profile showed some cards,
  // then the rest); rows that come later (scrolling) show in order as their photos arrive.
  let whole = $state(false);
  let first = $state(pageGate.closed);
  $effect(() => {
    if (!pageGate.closed) first = false;
  });
  const asked = $derived(first ? all().slice(0, firstScreen()) : all());
  const rows = $derived.by(() => {
    if (atOnce()) return all();
    const waiting = asked.findIndex((row) => {
      const post = photoPost(row);
      return post !== null && !warmed.has(post) && !readyPosts.has(post);
    });
    if (waiting < 0) return asked;
    return whole ? asked.slice(0, waiting) : [];
  });
  $effect(() => {
    // A reload empties the list: its new first rows wait for each other again.
    if (asked.length === 0) whole = false;
    else if (!whole && rows.length > 0) whole = true;
  });
  $effect(() => {
    if (!first) return;
    const cards = asked.map((row) => (row as { card?: ProjectCard }).card ?? (row as ProjectCard));
    askForPictures(...cards);
  });
  $effect(() => {
    const fresh = asked
      .map(photoPost)
      .filter((p): p is string => p !== null && !untrack(() => warmed.has(p)));
    if (fresh.length === 0) return;
    void warmPostPhotos(photos, fresh).then(() => fresh.forEach((p) => warmed.add(p)));
  });
  return {
    get rows() {
      return rows;
    },
  };
}
