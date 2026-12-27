import { t } from '#lib/i18n/index.ts';
import { chatTurnedAway } from '#lib/domain/blocks.ts';
import { callLineText } from '#lib/domain/callText.ts';
import type { ChatAttachment, ChatMessage } from '#lib/domain/chat.ts';
import {
  copyName,
  copyPage,
  type CopyChat,
  type CopyFile,
  type CopyLine,
} from '#lib/domain/chatCopy.ts';
import { base64, lockPage } from '#lib/domain/lockedPage.ts';
import type { ChatSummary } from '#lib/domain/messages.ts';
import { withoutCovered } from '#lib/domain/moderation.ts';
import { HOLDER_PREFIX } from '#lib/domain/serviceRequests.ts';
import { inNativeApp, saveToDownloads } from '#lib/holo/index.ts';

import { attachmentBlob } from './attachments.ts';
import { blockedSince } from './blocks.ts';
import { chatModeration } from './chatReports.ts';
import { joinChats, seedsOf } from '#lib/domain/oneChat.ts';
import { chatSummary, myChats } from './messages.ts';
import { allBefore, olderChatMessages } from './olderMessages.ts';
import { myAgent, namesOf } from './people.ts';

/**
 * "Save a copy" (ADR 0169): a chat, or all of your private chats, as one file that opens
 * without the app. Private chats live only with the people in them, so this is the one way to
 * keep one when the last device goes.
 */

/** A chat read and ready to save. */
interface Read {
  chat: ChatSummary;
  title: string;
  messages: ChatMessage[];
}

export interface Ready {
  chats: Read[];
  names: Record<string, string>;
  me: string;
  /** Photos and files in them, and their size together. */
  photos: number;
  files: number;
  bytes: number;
  /** Messages nobody online has right now, so aren't here. */
  missing: number;
  /** How many chats didn't answer, so aren't here. */
  unread: number;
}

export interface CopyChoice {
  files: boolean;
  password: string;
}

export interface Copy {
  blob: Blob;
  name: string;
  /** Files nobody who has them could be reached for. */
  missing: number;
}

function titleOf(chat: ChatSummary, me: string, names: Record<string, string>): string {
  if (chat.title?.trim()) return chat.title.trim();
  if (chat.kind === 'group') return t('Group chat');
  const partner = chat.members.find((m) => m !== me);
  return t('Your chat with {name}', { name: (partner && names[partner]) || t('someone') });
}

/** What was hidden or removed in the chat isn't in its copy either (ADR 0184). */
async function withoutHidden(seed: string, messages: ChatMessage[]): Promise<ChatMessage[]> {
  const ids = messages.map((m) => m.id);
  return withoutCovered(messages, await chatModeration(seed, ids), {
    covered: t('Hidden: reported for child abuse'),
    removed: t('Removed by a moderator'),
  });
}

/** Read the chats to save: `only` one, or every chat your Messages list shows. */
export async function readForCopy(only?: ChatSummary): Promise<Ready> {
  const me = await myAgent();
  let unread = 0;
  let found = only ? [only] : [];
  if (!only) {
    const [invites, blocked] = await Promise.all([myChats(), blockedSince()]);
    const settled = await Promise.allSettled(invites.map((i) => chatSummary(i.seed, i.at)));
    unread = settled.filter((r) => r.status === 'rejected').length;
    found = joinChats(
      settled.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : [])),
      me,
    )
      .filter(
        (c) =>
          c.member &&
          !c.hidden &&
          !c.blank &&
          !(c.kind === 'group' && c.title?.startsWith(HOLDER_PREFIX)) &&
          !chatTurnedAway(c, me, blocked),
      )
      .sort((a, b) => (b.last?.createdAt ?? b.invitedAt) - (a.last?.createdAt ?? a.invitedAt));
  }
  const read: { chat: ChatSummary; messages: ChatMessage[] }[] = [];
  let missing = 0;
  // One at a time: a hosted account's calls all queue on the same server.
  for (const chat of found) {
    try {
      // The whole chat, back to its first message (ADR 0171).
      // With the chats before it that the other person deleted (ADR 0197).
      const messages: ChatMessage[] = [];
      for (const seed of seedsOf(chat)) {
        const all = await allBefore((at, limit) => olderChatMessages(seed, at, limit), null);
        const kept = await withoutHidden(seed, all.messages);
        messages.push(...kept.map((m) => ({ ...m, earlier: seed })));
        missing += all.missing;
      }
      read.push({ chat, messages });
    } catch (e) {
      if (only) throw e;
      unread += 1;
    }
  }
  const people = read.flatMap((r) => [...r.chat.members, ...r.messages.map((m) => m.author)]);
  const names = await namesOf([...new Set([me, ...people])]);
  const chats = read.map((r) => ({ ...r, title: titleOf(r.chat, me, names) }));
  const all = chats.flatMap((c) => c.messages.flatMap((m) => m.attachments ?? []));
  return {
    chats,
    names,
    me,
    photos: all.filter((a) => a.kind === 'image').length,
    files: all.filter((a) => a.kind !== 'image').length,
    bytes: all.reduce((sum, a) => sum + a.size, 0),
    missing,
    unread,
  };
}

const PHOTO = /^image\/(jpeg|png|webp)$/;

async function fileOf(seed: string, a: ChatAttachment): Promise<CopyFile> {
  const image = a.kind === 'image' && PHOTO.test(a.mime);
  const blob = await attachmentBlob(seed, a).catch(() => null);
  if (!blob) return { name: a.name, image, data: null };
  // Anything but a photo only ever downloads, whatever its sender called it.
  const mime = image ? a.mime : 'application/octet-stream';
  const bytes = new Uint8Array(await blob.arrayBuffer());
  return { name: a.name, image, data: `data:${mime};base64,${base64(bytes)}` };
}

async function lineOf(ready: Ready, seed: string, m: ChatMessage, files: boolean) {
  const name = (agent: string): string =>
    agent === ready.me ? t('You') : (ready.names[agent] ?? t('Unnamed'));
  const line: CopyLine = {
    author: name(m.author),
    at: m.createdAt / 1000,
    body: m.body,
    quote: m.replyTo && !m.replyTo.deleted ? m.replyTo.preview : null,
    files: [],
    leftOut: 0,
  };
  if (m.kind === 'system') {
    return { ...line, author: null, body: t('{name} left the group.', { name: name(m.author) }) };
  }
  if (m.kind === 'call') {
    const body = callLineText({ own: m.author === ready.me, call: m.call ?? null });
    return { ...line, author: null, body };
  }
  const attached = m.attachments ?? [];
  if (!files) return { ...line, leftOut: attached.length };
  for (const a of attached) line.files.push(await fileOf(m.earlier ?? seed, a));
  return line;
}

/** Make the file. `progress` hears how much is read, from 0 to 1. */
export async function makeCopy(
  ready: Ready,
  choice: CopyChoice,
  progress: (done: number) => void,
): Promise<Copy> {
  const total = ready.chats.reduce((sum, c) => sum + c.messages.length, 0) || 1;
  let done = 0;
  const chats: CopyChat[] = [];
  for (const { chat, title, messages } of ready.chats) {
    const lines: CopyLine[] = [];
    for (const m of messages) {
      lines.push(await lineOf(ready, chat.id, m, choice.files));
      progress(++done / total);
    }
    chats.push({ title, lines });
  }
  const now = Date.now();
  const page = copyPage(chats, ready.names[ready.me] ?? t('Unnamed'), now);
  const parts = choice.password ? await lockPage(page, choice.password) : [...page];
  const [only] = chats;
  const title = chats.length === 1 && only ? only.title : t('Your chats');
  const missing = chats
    .flatMap((c) => c.lines.flatMap((l) => l.files))
    .filter((f) => !f.data).length;
  return { blob: new Blob(parts, { type: 'text/html' }), name: copyName(title, now), missing };
}

/** In the app: put the file in this device's Downloads folder; returns where. A browser saves
 * files itself, so there it is null. */
export async function keepOnDevice(copy: Copy): Promise<string | null> {
  if (!inNativeApp()) return null;
  return saveToDownloads(copy.name, new Uint8Array(await copy.blob.arrayBuffer()));
}
