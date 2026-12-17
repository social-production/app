/**
 * A chat shows whole (owner, 2026-12-17: opening a chat "loads then reloads as images and stuff
 * come in", and a linked photo message wasn't scrolled to because its photos above hadn't
 * loaded). Before the log first shows, the photos of its latest messages and of a linked one are
 * read and decoded; their bubbles then paint at full size straight away, so nothing below moves.
 */
import { tick, untrack } from 'svelte';

import type { ChatAttachment, ChatLine } from '#lib/domain/chat.ts';

import { centerAndHold } from './chatViewport.ts';

/** How many of the newest messages' photos are read before the log shows. */
const NEWEST = 40;
/** A photo that never arrives can't hold the chat longer than this. */
const WAIT_MS = 15_000;

// eslint-disable-next-line svelte/prefer-svelte-reactivity -- a cache, not shown state
const ready = new Map<string, string>();
const keyOf = (a: ChatAttachment): string => a.chunks[0] ?? '';

/** A photo's URL if it is already read and decoded, for its `<img>` to start with. */
export function readyUrl(a: ChatAttachment): string | undefined {
  return a.localUrl ?? ready.get(keyOf(a));
}

function decoded(url: string): Promise<void> {
  if (typeof Image === 'undefined') return Promise.resolve();
  const img = new Image();
  img.src = url;
  return img.decode().catch(() => undefined);
}

async function warm(
  fileUrl: (a: ChatAttachment) => Promise<string>,
  photos: ChatAttachment[],
): Promise<void> {
  const all = Promise.all(
    photos.map(async (a) => {
      if (readyUrl(a)) return;
      const url = await fileUrl(a).catch(() => null);
      if (!url) return;
      await decoded(url);
      ready.set(keyOf(a), url);
    }),
  );
  await Promise.race([all, new Promise((done) => setTimeout(done, WAIT_MS))]);
}

/** Call while the panel starts. `warm` turns true once the first messages' photos are in (at
 * once for a chat without files). */
export function warmFirst(
  lines: () => ChatLine[],
  fileUrl: () => ((a: ChatAttachment) => Promise<string>) | undefined,
  linked: () => string | null | undefined,
): { readonly warm: boolean } {
  let done = $state(false);
  let started = false;
  $effect(() => {
    const count = lines().length;
    if (started || count === 0) return;
    started = true;
    untrack(() => {
      const read = fileUrl();
      const all = lines();
      const link = linked();
      const picked = [...all.slice(-NEWEST), ...all.filter((l) => l.id === link)];
      const photos = picked.flatMap((l) => l.attachments.filter((a) => a.kind === 'image'));
      if (!read || photos.length === 0) return void (done = true);
      void warm(read, photos).then(() => (done = true));
    });
  });
  return {
    get warm() {
      return done;
    },
  };
}

/** Once the log is warm: a new message (anyone's) goes to the bottom, as on web, and a linked
 * message is centred and held there instead. A link not loaded yet is tried again as more
 * messages arrive. Call while the panel starts. */
export function arrive(
  first: { readonly warm: boolean },
  at: {
    count: () => number;
    link: () => string | null | undefined;
    log: () => HTMLElement | undefined;
    element: (id: string) => HTMLElement | undefined;
    bottom: () => void;
  },
): void {
  let shown: string | null = null;
  $effect(() => {
    const count = at.count();
    const link = at.link();
    if (!first.warm && count > 0) return;
    void tick().then(() => {
      if (!link) return at.bottom();
      if (shown === link) return;
      const target = at.element(link);
      const log = at.log();
      if (!target || !log) return at.bottom();
      shown = link;
      centerAndHold(log, target);
    });
  });
}
