import type { ChatSource } from '#lib/components/chat/chatState.svelte.ts';
import type { ChatSummary } from '#lib/domain/messages.ts';
import { isFresh } from '#lib/domain/oneChat.ts';
import { JoinedMessages } from '#lib/domain/joinedMessages.ts';
import { attachmentBlob } from '#lib/services/attachments.ts';
import { deleteChatMessage, listChatMessages, markChatRead } from '#lib/services/messages.ts';
import { olderChatMessages } from '#lib/services/olderMessages.ts';
import { chatFirst } from '#lib/services/priority.ts';

import { inTurn } from './writes.ts';

/** The parts of an open chat that may reach into the chats before it (ADR 0197): reading,
 * files, deleting your own messages, and marking read. */
export function joinedChat(
  chat: ChatSummary,
  me: string,
): Required<Pick<ChatSource, 'list' | 'older' | 'file' | 'remove'>> & {
  markRead: () => Promise<void>;
} {
  const parts = [...(chat.earlier ?? []), chat].map((c) => ({
    seed: c.id,
    freshBy: isFresh(c.id) ? c.creator : null,
    at: c.invitedAt,
  }));
  const partner = chat.members.find((m) => m !== me) ?? '';
  const all = new JoinedMessages(parts, me, partner, {
    list: listChatMessages,
    older: olderChatMessages,
  });
  let unread = (chat.earlier ?? []).filter((c) => c.unread > 0).map((c) => c.id);
  return {
    list: chatFirst(chat.id, all.list),
    older: all.older,
    file: (a) => attachmentBlob(all.seedOf(a.chunks[0] ?? ''), a),
    remove: async (id) => {
      await inTurn(() => deleteChatMessage(all.seedOf(id), id));
      all.changed();
    },
    markRead: async () => {
      const before = unread;
      unread = [];
      for (const seed of [...before, chat.id]) await markChatRead(seed);
    },
  };
}
