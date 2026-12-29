import { shareNotice } from './pushNotices.ts';
import type { ChatAttachment } from '#lib/domain/chat.ts';
import type { Contact } from '#lib/domain/messages.ts';
import type { Charter } from '#lib/domain/projects.ts';
import { shareMessage } from '#lib/domain/share.ts';
import {
  POST_MODE,
  THREAD_MODE,
  commentTree,
  postTitle,
  type CommentVotes,
  type DiscussionComment,
  type VoteDirection,
} from '#lib/domain/discussions.ts';
import {
  callCell,
  dropWritten,
  hashToString,
  stringToHash,
  type ActionHash,
} from '#lib/holo/index.ts';

import { projectAttachmentBlob, uploadProjectFiles } from './attachments.ts';
import { listMessages, postMessage, queued, type AttachmentWire } from './chat.ts';
import { allBefore, inGroups, olderProjectMessages } from './olderMessages.ts';
import { standsIn } from '#lib/domain/moderation.ts';
import { getMessageModeration } from './moderation.ts';
import { shareInChat } from './newChat.ts';
import { cellFor, cellOf, createProject } from './projects.ts';

/** Threads and posts (ADR 0070): commons spaces whose chat holds their comments. */
function charter(mode: string, title: string, body: string, tags: string[]): Charter {
  return {
    title,
    description: body.trim(),
    mode: mode as Charter['mode'],
    subtype: 'standard',
    location_label: '',
    phase: '',
    tags,
  };
}

/** `media::PHOTOS_MAX`: photos on one post, thread or request (ADR 0101). */
export const POST_PHOTOS_MAX = 10;

/**
 * Write a new space's photos after the space (ADR 0101): posts, threads and requests. If
 * that fails the space stands without them.
 */
export async function addSpacePhotos(id: string, photos: File[]): Promise<void> {
  if (!photos.length) return;
  await queued(async () => {
    const attachments = await uploadProjectFiles(id, photos);
    await callCell<ActionHash>(await cellFor(id), 'discussion', 'set_post_media', attachments);
  });
  photoLists.delete(id);
}

/** web's createThread: a title, a body, at least one channel or community tag, and photos. */
export async function createThread(
  title: string,
  body: string,
  tags: string[],
  photos: File[] = [],
): Promise<string> {
  const id = await createProject(charter(THREAD_MODE, title.trim(), body, tags));
  await addSpacePhotos(id, photos).catch(() => undefined);
  return id;
}

/**
 * web's createPost: a public note on your personal feed, with up to ten photos (ADR 0101).
 * The photos are written after the post; if that fails the post stands without them.
 */
export async function createPost(body: string, photos: File[] = []): Promise<string> {
  const id = await createProject(charter(POST_MODE, postTitle(body), body, []));
  await addSpacePhotos(id, photos);
  return id;
}

const photoLists = new Map<string, Promise<ChatAttachment[]>>();

/** Forget a space's photo list after its author edits it. */
export function forgetPhotos(id: string): void {
  photoLists.delete(id);
}

/** A space's photos, read once per session; an unreachable read is retried. */
export function postPhotos(id: string): Promise<ChatAttachment[]> {
  let list = photoLists.get(id);
  if (!list) {
    list = cellFor(id)
      .then((cell) => callCell<AttachmentWire[]>(cell, 'discussion', 'post_media', null))
      .then((wire) => wire.map((a) => ({ ...a, chunks: a.chunks.map(hashToString) })));
    photoLists.set(id, list);
    list.catch(() => photoLists.delete(id));
  }
  return list;
}

/** One comment's or chat message's photos now (a feed's comment row, ADR 0151). */
export async function messagePhotos(space: string, message: string): Promise<ChatAttachment[]> {
  const cell = await cellFor(space);
  const wire = await callCell<AttachmentWire[]>(
    cell,
    'discussion',
    'message_photos',
    stringToHash(message),
  );
  return wire.map((a) => ({ ...a, chunks: a.chunks.map(hashToString) }));
}

const photoUrls = new Map<string, Promise<string>>();

/** One photo of a post as an object URL, kept for the session. */
export function postPhotoUrl(id: string, photo: ChatAttachment): Promise<string> {
  const key = photo.chunks.join('.');
  let url = photoUrls.get(key);
  if (!url) {
    url = projectAttachmentBlob(id, photo).then((blob) => URL.createObjectURL(blob));
    photoUrls.set(key, url);
    url.catch(() => photoUrls.delete(key));
  }
  return url;
}

interface VoteWire {
  id: ActionHash;
  count: number;
  mine: VoteDirection;
}

/** A newest page this long may have more before it (a full one is 200, less a few). */
const MAYBE_MORE = 150;

/** Every comment as web's tree, each with its score, your vote and its report. */
export async function listComments(id: string): Promise<DiscussionComment[]> {
  let messages = await listMessages(id);
  const first = messages[0];
  if (first && messages.length >= MAYBE_MORE) {
    const from = { at: first.createdAt, id: first.id };
    const before = await allBefore((at, limit) => olderProjectMessages(id, at, limit), from);
    messages = [...before.messages, ...messages];
  }
  const votes: Record<string, CommentVotes> = {};
  if (!messages.length) return [];
  const ids = messages.map((m) => m.id);
  const { cell, seed } = await cellOf(id);
  const [wire, moderation] = await Promise.all([
    Promise.all(
      inGroups(ids).map((g) =>
        callCell<VoteWire[]>(cell, 'discussion', 'message_votes', g.map(stringToHash)),
      ),
    ).then((groups) => groups.flat()),
    // An unreadable report leaves the comments shown as they are.
    getMessageModeration(id, ids).catch(() => ({})),
  ]);
  // The words of a comment that is covered or taken down don't stay on the device.
  if (Object.values(moderation).some((m) => standsIn(m))) dropWritten(seed);
  for (const v of wire) votes[hashToString(v.id)] = { count: v.count, mine: v.mine };
  return commentTree(messages, votes, moderation);
}

/** web's addComment: a comment, or a reply to one, with up to four photos. */
export function addComment(
  id: string,
  body: string,
  parent: string | null,
  photos: File[] = [],
): Promise<string> {
  return postMessage(id, body.trim(), parent, photos);
}

/** web's setVote on a comment: 1 up, -1 down, 0 takes it back. */
export async function voteComment(
  id: string,
  comment: string,
  direction: VoteDirection,
): Promise<void> {
  const cell = await cellFor(id);
  await queued(() =>
    callCell<null>(cell, 'discussion', 'vote_message', {
      message: stringToHash(comment),
      direction,
    }),
  );
}

/** shares.py for a thread or post: the link goes into your direct chat with them. */
export async function shareDiscussion(
  to: Contact,
  kind: 'thread' | 'post',
  title: string,
  url: string,
): Promise<void> {
  await shareInChat(to, shareMessage(kind, title, url));
  void shareNotice(to.agent, kind, title, url);
}
