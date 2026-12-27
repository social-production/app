import type { ChatSource } from '#lib/components/chat/chatState.svelte.ts';
import type { ChatReportCalls } from '#lib/components/chat/chatModeration.svelte.ts';
import type { ChatSummary } from '#lib/domain/messages.ts';
import { isFresh } from '#lib/domain/oneChat.ts';
import { JoinedMessages } from '#lib/domain/joinedMessages.ts';
import type { Moderation } from '#lib/domain/moderation.ts';
import { attachmentBlob } from '#lib/services/attachments.ts';
import { chatModeration, voteOnChatReport } from '#lib/services/chatReports.ts';
import { deleteChatMessage, listChatMessages, markChatRead } from '#lib/services/messages.ts';
import { olderChatMessages } from '#lib/services/olderMessages.ts';
import { chatFirst } from '#lib/services/priority.ts';

import { inTurn } from './writes.ts';

/** The parts of an open chat that may reach into the chats before it (ADR 0197): reading,
 * reports, files, deleting your own messages, and marking read. */
export function joinedChat(
  chat: ChatSummary,
  me: string,
): Required<Pick<ChatSource, 'list' | 'older' | 'file' | 'remove'>> & {
  markRead: () => Promise<void>;
  reports: Pick<ChatReportCalls, 'read' | 'vote'>;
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
  // What is hidden in a chat before this one stays hidden here too (ADR 0184).
  const reportedIn = new Map<string, string>();
  const reports = {
    read: async (ids: string[]) => {
      const out: Record<string, Moderation> = {};
      for (const { seed } of parts) {
        const read = await chatModeration(
          seed,
          ids.filter((id) => all.seedOf(id) === seed),
        );
        for (const m of Object.values(read)) if (m.report) reportedIn.set(m.report.id, seed);
        Object.assign(out, read);
      }
      return out;
    },
    vote: (report: string, yes: boolean) =>
      inTurn(() => voteOnChatReport(reportedIn.get(report) ?? chat.id, report, yes)),
  };
  let unread = (chat.earlier ?? []).filter((c) => c.unread > 0).map((c) => c.id);
  return {
    list: chatFirst(chat.id, all.list),
    older: all.older,
    file: (a) => attachmentBlob(all.seedOf(a.chunks[0] ?? ''), a),
    remove: async (id) => {
      await inTurn(() => deleteChatMessage(all.seedOf(id), id));
      all.changed();
    },
    reports,
    markRead: async () => {
      const before = unread;
      unread = [];
      for (const seed of [...before, chat.id]) await markChatRead(seed);
    },
  };
}
