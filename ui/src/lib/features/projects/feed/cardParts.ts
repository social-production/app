/**
 * What a feed card reads by itself, and so waits for before it comes in (ADR 0205): a post's
 * photos, and the repository line of a software project. In the app that line came in up to 8 s
 * after its card, and moved the cards under it.
 */
import {
  PHOTO_MODES,
  readyPosts,
  warmPostPhotos,
  type PostPhotoSource,
} from '#lib/components/cards/postPhotoSource.ts';
import type { RepositorySource } from '#lib/components/cards/repositorySource.ts';

const REPOSITORY = 'repository:';
/** A line that never arrives can't hold a feed for longer. */
const LONGEST_MS = 20_000;

/** The parts the device has. */
const readyLines = new Set<string>();

export interface CardSources {
  photos: PostPhotoSource;
  repositories: RepositorySource | undefined;
}

/** What `row` waits for: a post's, thread's or request's id, `space/message` for a comment row that
 * has photos (ADR 0151), a software project's repository; null for a row with nothing to wait for. */
export function cardPart(row: unknown): string | null {
  const comment = (
    row as { comment?: { photos?: boolean; message: string; space: { id: string } } }
  )?.comment;
  if (comment) return comment.photos ? `${comment.space.id}/${comment.message}` : null;
  const card = (row as { card?: unknown } | null)?.card ?? row;
  const c = card as { id?: unknown; mode?: unknown; subtype?: unknown } | null;
  if (!c || typeof c.id !== 'string' || typeof c.mode !== 'string') return null;
  if (c.subtype === 'software') return REPOSITORY + c.id;
  return PHOTO_MODES.has(c.mode) ? c.id : null;
}

export const partReady = (part: string): boolean => readyPosts.has(part) || readyLines.has(part);

async function getPart({ photos, repositories }: CardSources, part: string): Promise<void> {
  if (!part.startsWith(REPOSITORY)) return warmPostPhotos(photos, [part]);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise((done) => (timer = setTimeout(done, LONGEST_MS)));
  // Without an answer the card shows without the line.
  const read = repositories?.of(part.slice(REPOSITORY.length)).catch(() => null);
  await Promise.race([read, late]);
  clearTimeout(timer);
  readyLines.add(part);
}

/** Resolves when all of `parts` are here, or after 20 s; `here` hears of each as it comes, so one
 * slow answer doesn't hold up the cards above it. */
export async function getParts(
  sources: CardSources,
  parts: string[],
  here: (part: string) => void = () => undefined,
): Promise<void> {
  await Promise.all(parts.map((part) => getPart(sources, part).then(() => here(part))));
}
