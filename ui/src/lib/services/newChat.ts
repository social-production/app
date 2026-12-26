import type { ChatSummary, NewChat } from '#lib/domain/messages.ts';
import { joinChats } from '#lib/domain/oneChat.ts';

import { chatSummary, myChats, postChatMessage, startChat } from './messages.ts';
import { myAgent } from './people.ts';

/** Every chat you're in, those that go on from a deleted one joined to it (ADR 0197). */
export async function joinedChats(): Promise<ChatSummary[]> {
  const [me, invites] = await Promise.all([myAgent(), myChats()]);
  const found = await Promise.all(invites.map((c) => chatSummary(c.seed, c.at).catch(() => null)));
  return joinChats(
    found.filter((c) => c !== null),
    me,
  );
}

/**
 * Start what the compose sheet asked for, or post into the direct chat you already have with
 * that person (web's start_direct_conversation reuses it). `known` saves reading every chat
 * when the caller already has the list. Returns the chat's id.
 */
export async function sendNewChat(
  chat: NewChat,
  known?: ChatSummary[],
  files: File[] = [],
): Promise<string> {
  const [only] = chat.members;
  if (chat.kind === 'direct' && only) {
    const existing = (known ?? (await joinedChats())).find(
      (c) => c.kind === 'direct' && c.members.length === 2 && c.members.includes(only.agent),
    );
    if (existing) {
      await postChatMessage(existing.id, chat.body, null, files);
      return existing.id;
    }
  }
  const members = chat.members.map((m) => m.agent);
  // A group may start empty (New group names it and creates it; the first message follows).
  const seed = await startChat(chat.kind, members, chat.title || null, null);
  if (chat.body || files.length > 0) await postChatMessage(seed, chat.body, null, files);
  return seed;
}
