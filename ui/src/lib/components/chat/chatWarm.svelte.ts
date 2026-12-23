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

type FileUrl = (a: ChatAttachment) => Promise<string>;

/** Decoded photo URLs per chat view, by its `fileUrl`: a chat frees its URLs when it closes
 * (`ChatState.dispose`), so a URL kept past that would show a broken photo next time (owner,
 * 2026-12-17). A new view has a new `fileUrl` and so starts afresh. */
const views = new WeakMap<FileUrl, Map<string, string>>();
const keyOf = (a: ChatAttachment): string => a.chunks[0] ?? '';

function readyOf(fileUrl: FileUrl): Map<string, string> {
  let ready = views.get(fileUrl);
  if (!ready) {
    ready = new Map();
    views.set(fileUrl, ready);
  }
  return ready;
}

/** A photo's URL if this chat view already read and decoded it, for its `<img>` to start with. */
export function readyUrl(fileUrl: FileUrl | undefined, a: ChatAttachment): string | undefined {
  return a.localUrl ?? (fileUrl ? views.get(fileUrl)?.get(keyOf(a)) : undefined);
}

function decoded(url: string): Promise<void> {
  if (typeof Image === 'undefined') return Promise.resolve();
  const img = new Image();
  img.src = url;
  return img.decode().catch(() => undefined);
}

/** Photos of older messages about to show; a slow one holds them up only briefly. */
export function warmPhotos(fileUrl: FileUrl, files: ChatAttachment[]): Promise<void> {
  const photos = files.filter((a) => a.kind === 'image');
  return photos.length ? warm(fileUrl, photos, 4_000) : Promise.resolve();
}

async function warm(fileUrl: FileUrl, photos: ChatAttachment[], most = WAIT_MS): Promise<void> {
  const ready = readyOf(fileUrl);
  const all = Promise.all(
    photos.map(async (a) => {
      if (readyUrl(fileUrl, a)) return;
      const url = await fileUrl(a).catch(() => null);
      if (!url) return;
      await decoded(url);
      ready.set(keyOf(a), url);
    }),
  );
  await Promise.race([all, new Promise((done) => setTimeout(done, most))]);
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
 * message is centred and held there instead, reading back to it if it is an old one. Older
 * messages arriving at the top move nothing. Call while the panel starts. */
export function arrive(
  first: { readonly warm: boolean },
  at: {
    /** The newest message's id; undefined in an empty chat. */
    newest: () => string | undefined;
    link: () => string | null | undefined;
    log: () => HTMLElement | undefined;
    reach: (id: string) => Promise<HTMLElement | undefined>;
    bottom: () => void;
  },
): void {
  let shown: string | null = null;
  // The id, not the list: the list is new after every refresh and every older page.
  const last = $derived(at.newest());
  $effect(() => {
    const newest = last;
    const link = at.link();
    if (!first.warm && newest) return;
    void tick().then(async () => {
      if (!link) return at.bottom();
      if (shown === link) return;
      const target = await untrack(() => at.reach(link));
      const log = at.log();
      if (!target || !log) return at.bottom();
      shown = link;
      centerAndHold(log, target);
    });
  });
}
