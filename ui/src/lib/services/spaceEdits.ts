import type { ChatAttachment } from '#lib/domain/chat.ts';
import { callCell, callZome, stringToHash, type ActionHash } from '#lib/holo/index.ts';

import { uploadProjectFiles } from './attachments.ts';
import { queued, toAttachment, type AttachmentWire } from './chat.ts';
import { forgetPhotos } from './discussions.ts';
import { noteComment, unnoteComment } from './profileNotes.ts';
import { cellFor, cellOf, listingFor } from './projects.ts';
import type { Charter } from '#lib/domain/projects.ts';

/**
 * Editing and deleting your own posts, threads and comments (ADR 0151). Edits are chat
 * messages by the author (`edit_post`, `edit_message`); a deleted post or thread leaves the
 * directory (`delete_listing`).
 */

/** A post's or thread's photos and its author's edits. */
export interface SpaceVersion {
  photos: ChatAttachment[];
  title: string | null;
  text: string | null;
  /** Microseconds; null when never edited. */
  editedAt: number | null;
}

interface VersionWire {
  attachments: AttachmentWire[];
  title: string | null;
  text: string | null;
  edited_at: number | null;
}

/** What a post or thread shows now. */
export async function spaceVersion(id: string): Promise<SpaceVersion> {
  const v = await callCell<VersionWire>(await cellFor(id), 'discussion', 'post_version', null);
  return {
    photos: v.attachments.map(toAttachment),
    title: v.title,
    text: v.text,
    editedAt: v.edited_at,
  };
}

/** Photos kept from before (already uploaded) and new files to upload. */
export interface PhotoEdit {
  keep: ChatAttachment[];
  add: File[];
}

const toWire = (a: ChatAttachment) => ({ ...a, chunks: a.chunks.map(stringToHash) });

async function photosOf(id: string, photos: PhotoEdit): Promise<unknown[]> {
  const added = photos.add.length ? await uploadProjectFiles(id, photos.add) : [];
  return [...photos.keep.map(toWire), ...added];
}

/** Save your post's or thread's new words and photos (and a thread's title). Its directory
 * listing follows, so search, comment rows and links show the new title and words. */
export async function editSpace(
  id: string,
  charter: Charter,
  edit: { title: string | null; text: string; photos: PhotoEdit },
): Promise<void> {
  await queued(async () => {
    const attachments = await photosOf(id, edit.photos);
    await callCell<ActionHash>(await cellFor(id), 'discussion', 'edit_post', {
      title: edit.title?.trim() ?? null,
      text: edit.text.trim(),
      attachments,
    });
  });
  forgetPhotos(id);
  await relist(id, charter, edit.title?.trim() || charter.title, edit.text.trim());
}

/** Best effort: the page already shows the edit (`post_version`). */
async function relist(id: string, charter: Charter, title: string, text: string): Promise<void> {
  try {
    const { seed } = await cellOf(id);
    const listing = listingFor(seed, { ...charter, title, description: text });
    await queued(() =>
      callZome<ActionHash>('directory', 'identity', 'update_listing', {
        id: stringToHash(id),
        listing,
      }),
    );
  } catch {
    // The listing keeps its old words; the page and feed cards still show the new ones.
  }
}

/** Delete your post or thread: it leaves every feed and your profile. */
export async function deleteSpace(id: string): Promise<void> {
  await callZome<null>('directory', 'identity', 'delete_listing', stringToHash(id));
}

/** Save your comment's (or chat message's) new words and photos. */
export async function editComment(
  space: string,
  message: string,
  body: string,
  photos: PhotoEdit,
  /** The author it replied to, for the feed's note. */
  answered: string | null = null,
): Promise<void> {
  await queued(async () => {
    const attachments = await photosOf(space, photos);
    await callCell<ActionHash>(await cellFor(space), 'discussion', 'edit_message', {
      message: stringToHash(message),
      body: body.trim(),
      attachments,
    });
  });
  // The feed's note of it carries its new opening words.
  await unnoteComment(message);
  await noteComment(space, message, body, answered, photos.keep.length + photos.add.length);
}

/** Whether its author deleted this post or thread (its listing says "Deleted"). */
export async function spaceDeleted(id: string): Promise<boolean> {
  const found = await callZome<{ listing: { phase: string } } | null>(
    'directory',
    'identity',
    'get_listing',
    stringToHash(id),
  ).catch(() => null);
  return found?.listing.phase === 'Deleted';
}
