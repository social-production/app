import type { ChatMessage } from '#lib/domain/chat.ts';
import type { ChatSummary } from '#lib/domain/messages.ts';
import { isFresh, lateMessages } from '#lib/domain/oneChat.ts';

import { attachmentBlob } from './attachments.ts';
import {
  chatPeerReadAt,
  deleteChatMessage,
  listChatMessages,
  postChatMessage,
} from './messages.ts';

/** Being moved now: the list is read again meanwhile. */
const moving = new Set<string>();

async function filesOf(seed: string, m: ChatMessage): Promise<File[]> {
  const files: File[] = [];
  for (const a of m.attachments ?? [])
    files.push(new File([await attachmentBlob(seed, a)], a.name, { type: a.mime }));
  return files;
}

/**
 * What you wrote in a chat after the other person deleted it and before your app knew moves to the
 * chat that took its place (ADR 0197): written there first, then taken out of the old one.
 */
export async function moveLateMessages(
  chats: ChatSummary[],
  me: string,
  inTurn: <T>(write: () => Promise<T>) => Promise<T>,
): Promise<void> {
  for (const chat of chats) {
    const before = chat.earlier?.at(-1);
    if (!before?.last || !isFresh(chat.id) || chat.creator === me) continue;
    if (before.last.createdAt <= chat.invitedAt || moving.has(chat.id)) continue;
    moving.add(chat.id);
    try {
      const readAt = await chatPeerReadAt(before.id);
      const all = await listChatMessages(before.id);
      const micros = readAt === null ? null : readAt * 1000;
      for (const m of lateMessages(chat, all, micros, me)) {
        const files = await filesOf(before.id, m);
        await inTurn(() => postChatMessage(chat.id, m.body, null, files));
        await inTurn(() => deleteChatMessage(before.id, m.id));
      }
    } finally {
      moving.delete(chat.id);
    }
  }
}
