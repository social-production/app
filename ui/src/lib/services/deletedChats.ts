import type { ChatSummary } from '#lib/domain/messages.ts';
import { isFresh, seedsOf } from '#lib/domain/oneChat.ts';
import {
  callCell,
  callZome,
  chatClones,
  conversationCell,
  forgetChat,
  freshChatSeed,
  hostedWithMe,
  type ChatClone,
} from '#lib/holo/index.ts';

import { blockedSet } from './blocks.ts';
import { chatSummary, startChat } from './messages.ts';
import { myAgent } from './people.ts';

/**
 * Deleting a private chat for yourself, on all your devices (ADR 0197). The order matters, so that
 * stopping half-way harms nothing: look for messages nobody else holds yet, start the chat that
 * takes its place, write the note your devices act on, and only then remove this device's copy.
 */

const inbox = <T>(fn: string, payload?: unknown): Promise<T> =>
  callZome<T>('conversation', 'messages', fn, payload);

/** A device waits this long for its own unsent messages before it deletes its copy anyway. */
const WAIT_MS = 7 * 24 * 60 * 60 * 1000;

interface UnsentWire {
  messages: number;
  leaving: boolean;
  joined: boolean;
  request: boolean;
}

/** What deleting a chat now would lose. */
export interface DeleteCheck {
  /** Your messages that haven't reached anyone else. */
  unsent: number;
  /** A request to a service in it still waits for an answer. */
  request: boolean;
}

async function unsentIn(seed: string, others: () => Promise<string[]>): Promise<UnsentWire> {
  const found = await callCell<UnsentWire>(await conversationCell(seed), 'messages', 'unsent');
  // Two website accounts live on one server, where nothing is sent and so nothing is receipted.
  const waits = found.messages > 0 || found.leaving;
  if (waits && found.joined && (await hostedWithMe(await others())))
    return { ...found, messages: 0, leaving: false };
  return found;
}

export async function checkBeforeDeleting(chat: ChatSummary): Promise<DeleteCheck> {
  const me = await myAgent();
  const others = chat.members.filter((m) => m !== me);
  const found = await Promise.all(seedsOf(chat).map((s) => unsentIn(s, async () => others)));
  return {
    unsent: found.reduce((sum, f) => sum + f.messages, 0),
    request: found.some((f) => f.request),
  };
}

async function drop(clone: ChatClone): Promise<void> {
  await inbox<null>('drop_chat', { dna: clone.dna, running: clone.running });
  forgetChat(clone.seed);
}

/** Delete a chat with one person on all your devices. A new, empty one takes its place, so they can
 * still write to you; not when you blocked them. */
export async function deleteChat(chat: ChatSummary): Promise<void> {
  const me = await myAgent();
  const partner = chat.members.find((m) => m !== me);
  // Started by an attempt that stopped before the note: still good.
  const ready = isFresh(chat.id) && chat.creator === me && !chat.spoken;
  const gone = ready ? seedsOf(chat).slice(0, -1) : seedsOf(chat);
  if (!ready && partner && !(await blockedSet()).has(partner))
    await startChat('direct', [partner], null, null, freshChatSeed(me));
  await inbox<null>('delete_chats', gone);
  const here = await chatClones();
  // One that fails now goes at the next round (`sweepDeletedChats`): the note is written.
  await Promise.allSettled(here.filter((c) => gone.includes(c.seed)).map(drop));
}

/** After you left a group: its messages go too, once the others know that you left. */
export async function deleteLeftGroup(seed: string): Promise<void> {
  await inbox<null>('delete_chats', [seed]);
  await sweepDeletedChats();
}

/** Remove this device's copies of chats you deleted, here or on another device. */
export async function sweepDeletedChats(): Promise<void> {
  const gone = await inbox<{ seed: string; at: number }[]>('deleted_chats');
  if (gone.length === 0) return;
  const since = new Map(gone.map((c) => [c.seed, c.at / 1000]));
  for (const clone of await chatClones()) {
    const at = since.get(clone.seed);
    if (at === undefined) continue;
    if (clone.running && Date.now() - at < WAIT_MS) {
      const others = async () => {
        const me = await myAgent();
        return (await chatSummary(clone.seed, 0)).members.filter((m) => m !== me);
      };
      const left = await unsentIn(clone.seed, others);
      if (left.messages > 0 || left.leaving) continue;
    }
    await drop(clone);
  }
}
