import { getContext, setContext } from 'svelte';

import type { ChatAttachment } from '#lib/domain/chat.ts';

/**
 * Where a post's photos come from (ADR 0101). Components stay presentational (CODE_RULES):
 * the shell provides the reads (`providePostPhotoSource`).
 */
export interface PostPhotoSource {
  /** The post's photos; empty when it has none. */
  list: (post: string) => Promise<ChatAttachment[]>;
  /** One photo as a URL an `<img>` can show. */
  url: (post: string, photo: ChatAttachment) => Promise<string>;
  /** One comment's or chat message's photos in a space (ADR 0151). */
  message?: (space: string, message: string) => Promise<ChatAttachment[]>;
}

const KEY = Symbol('post-photo-source');
const NONE: PostPhotoSource = {
  list: () => Promise.resolve([]),
  url: () => Promise.reject(new Error('no photo source')),
};

export function providePostPhotoSource(source: PostPhotoSource): void {
  setContext(KEY, source);
}

export function postPhotoSource(): PostPhotoSource {
  return getContext<PostPhotoSource | undefined>(KEY) ?? NONE;
}

/** Lists and addresses already read this session, so a post seen before shows its photos at
 * once instead of an empty space that fills in (owner, 2026-12-10: "images reload under
 * posts"), and coming back to the feed finds cards at the height they had. */
export const knownLists = new Map<string, ChatAttachment[]>();
export const knownUrls = new Map<string, string>();
export const urlKey = (photo: ChatAttachment): string => photo.chunks.join('.');
/** Posts whose shown photos are read and decoded: their cards paint whole. */
export const readyPosts = new Set<string>();

/** Spaces that can carry photos (ADR 0101, 0151): their cards wait for them. */
export const PHOTO_MODES: ReadonlySet<string> = new Set(['post', 'thread', 'help-request']);

/** How many photos a post shows in the feed (the rest open full screen). */
const SHOWN = 4;

/** Read one picture fully, so it paints the moment its card appears. */
function decoded(url: string): Promise<void> {
  if (typeof Image === 'undefined') return Promise.resolve();
  const img = new Image();
  img.src = url;
  return img.decode().catch(() => undefined);
}

/** `key` is a post's id, or `space/message` for a comment's or chat message's photos. */
async function warmOne(source: PostPhotoSource, key: string): Promise<void> {
  const [post = '', message] = key.split('/');
  const read = (): Promise<ChatAttachment[]> =>
    message ? (source.message?.(post, message) ?? Promise.resolve([])) : source.list(post);
  const list = knownLists.get(key) ?? (await read());
  knownLists.set(key, list);
  await Promise.all(
    list.slice(0, SHOWN).map(async (photo) => {
      const known = knownUrls.get(urlKey(photo));
      const url = known ?? (await source.url(post, photo));
      knownUrls.set(urlKey(photo), url);
      await decoded(url);
    }),
  );
  readyPosts.add(key);
}

/** Fetch these posts' photos before their cards show (owner, 2026-12-14: "load the feed
 * completely including images instead of rushing it"; 2026-12-15: still saw text before its
 * photo, so the wait is long). Gives up only after `waitMs`, so a photo that never arrives
 * can't hold a feed forever; that card then shows its photos as they come. */
export function warmPostPhotos(
  source: PostPhotoSource,
  posts: string[],
  waitMs = 20000,
): Promise<void> {
  // A read that fails counts as done: the card shows without its photos rather than asking
  // again behind a placeholder.
  const all = Promise.all(posts.map((p) => warmOne(source, p).catch(() => readyPosts.add(p))));
  const late = new Promise<void>((done) => setTimeout(done, waitMs));
  return Promise.race([all.then(() => undefined), late]);
}
