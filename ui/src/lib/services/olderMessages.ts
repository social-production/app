import type { ChatMessage, ChatPlace, OlderMessages } from '#lib/domain/chat.ts';
import {
  callCell,
  conversationCell,
  hashToString,
  stringToHash,
  type ActionHash,
} from '#lib/holo/index.ts';

import { discussion, toChatMessage, type MessageWire, type ProjectRef } from './chat.ts';

/** Reading chats back to their first message (ADR 0171). */

/** The zomes' answer to `older_messages` (both chats' are the same). */
interface OlderWire {
  messages: MessageWire[];
  next: { at: number; id: ActionHash } | null;
  missing: number;
}

const olderInput = (before: ChatPlace | null, limit?: number) => ({
  before: before && { at: before.at, id: stringToHash(before.id) },
  limit: limit ?? null,
});

const toOlder = (w: OlderWire): OlderMessages => ({
  messages: w.messages.map(toChatMessage),
  next: w.next && { at: w.next.at, id: hashToString(w.next.id) },
  missing: w.missing,
});

/** The project chat's messages before `before`, back to the first (ADR 0171). */
export async function olderProjectMessages(
  project: ProjectRef,
  before: ChatPlace | null,
  limit?: number,
): Promise<OlderMessages> {
  return toOlder(await discussion<OlderWire>(project, 'older_messages', olderInput(before, limit)));
}

/** The most messages a page can hold: for reading a whole chat in few calls. */
const BIG_PAGE = 1_000;

/** Every message before `before` (null: the whole chat), page by page, oldest first. */
export async function allBefore(
  older: (before: ChatPlace | null, limit: number) => Promise<OlderMessages>,
  before: ChatPlace | null,
): Promise<{ messages: ChatMessage[]; missing: number }> {
  const pages: ChatMessage[][] = [];
  let missing = 0;
  for (let from = before; ;) {
    const page = await older(from, BIG_PAGE);
    pages.unshift(page.messages);
    missing += page.missing;
    if (!page.next) return { messages: pages.flat(), missing };
    from = page.next;
  }
}

/** `ids` in groups the zomes' per-message reads take (200 at most). */
export function inGroups(ids: string[]): string[][] {
  const out: string[][] = [];
  for (let i = 0; i < ids.length; i += 200) out.push(ids.slice(i, i + 200));
  return out;
}

/** A direct or group chat's messages before `before`, back to the first (ADR 0171). */
export async function olderChatMessages(
  seed: string,
  before: ChatPlace | null,
  limit?: number,
): Promise<OlderMessages> {
  return toOlder(
    await callCell<OlderWire>(
      await conversationCell(seed),
      'messages',
      'older_messages',
      olderInput(before, limit),
    ),
  );
}
