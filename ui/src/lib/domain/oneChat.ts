import type { ChatMessage } from './chat.ts';
import type { ChatSummary } from './messages.ts';

/**
 * A chat you delete goes from your devices for good, and they can't join it again (ADR 0197). So a
 * new chat with the same person takes its place, and the other person's app shows both as one
 * conversation. The new one says so in its address, which only the two of you know: its random part
 * starts with a sign the others never have.
 */
const FRESH = '_';

export const freshNonce = (nonce: string): string => `${FRESH}${nonce}`;

/** A chat its starter began after deleting the one before. */
export const isFresh = (seed: string): boolean => /^[^.]+\.direct\._/.test(seed);

/** Your chats, where one that goes on from others holds those as `earlier`, oldest first. */
export function joinChats(chats: ChatSummary[], me: string): ChatSummary[] {
  const out: ChatSummary[] = [];
  const withPerson: Record<string, ChatSummary[]> = {};
  for (const c of chats) {
    const partner = c.kind === 'direct' ? c.members.find((m) => m !== me) : undefined;
    if (partner) (withPerson[partner] ??= []).push(c);
    else out.push(c);
  }
  for (const all of Object.values(withPerson)) {
    all.sort((a, b) => a.invitedAt - b.invitedAt);
    const at = all.findLastIndex((c) => isFresh(c.id));
    if (at >= 0) out.push(joinOne(all.slice(0, at + 1)));
    out.push(...all.slice(at + 1));
  }
  return out;
}

function joinOne(parts: ChatSummary[]): ChatSummary {
  const head = parts[parts.length - 1] as ChatSummary;
  const earlier = parts.slice(0, -1);
  /** The one the list shows: the newest that anyone wrote in. */
  const spoken = parts.findLast((c) => c.last) ?? head;
  return {
    ...head,
    earlier,
    spoken: !!head.last,
    blank: !spoken.last,
    last: spoken.last,
    unread: parts.reduce((sum, c) => sum + c.unread, 0),
    pinned: parts.some((c) => c.pinned),
    muted: parts.some((c) => c.muted),
    hidden: spoken.hidden,
  };
}

/** Every chat this conversation is made of, oldest first. */
export const seedsOf = (chat: ChatSummary): string[] => [
  ...(chat.earlier ?? []).map((c) => c.id),
  chat.id,
];

/** The conversation a chat's address belongs to, its earlier chats included. */
export const chatWith = (chats: ChatSummary[], seed: string | null): ChatSummary | undefined =>
  chats.find((c) => c.id === seed || c.earlier?.some((e) => e.id === seed));

/**
 * What you wrote in the chat before, after the other person had deleted it and before your app
 * knew: nobody will read it there, so it moves to the new one. `readAt`: how far they had read, in
 * Holochain micros.
 */
export function lateMessages(
  chat: ChatSummary,
  before: ChatMessage[],
  readAt: number | null,
  me: string,
): ChatMessage[] {
  if (!isFresh(chat.id) || chat.creator === me) return [];
  return before.filter(
    (m) =>
      m.author === me &&
      (m.kind ?? 'text') === 'text' &&
      m.createdAt > chat.invitedAt &&
      (readAt === null || m.createdAt > readAt),
  );
}
