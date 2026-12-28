import { chatLink, judgeChat } from '#lib/domain/chatNotices.ts';
import { chatsOnScreen, personBehind, sendNotice, type Notice } from '#lib/holo/index.ts';

import { isBlocked } from './blocks.ts';
import { chatList } from './chatList.ts';
import { clip } from './notices.ts';
import { viewer } from './people.ts';

/**
 * A private chat's message tells the others' closed apps (ADR 0199). The titles are for apps from
 * before it, which show a notice as it is; newer ones word it from what they know of the chat.
 */
export interface ToldChat {
  id: string;
  /** The group's name; null for a direct chat or a group without one. */
  title: string | null;
  members: string[];
}

interface Message {
  chat: ToldChat;
  body: string;
  /** Those it @mentions. */
  mentioned: Set<string>;
}

/** After a message, what follows within this long goes as one notice with the newest words: ten
 * quick messages are a few calls, not ten, and the others' phones aren't woken for each. */
const TOGETHER_MS = 4_000;
/** Enough for a notification, and it leaves room for the sender's pass in a push. */
const WORDS_MAX = 180;

/** Chats told a moment ago, with what was written since. */
const lately = new Map<string, { next: Message | null; timer: ReturnType<typeof setTimeout> }>();
let watching = false;

const isPhoto = (file: File): boolean => /^image\/(jpeg|png|webp)$/.test(file.type);

/** What the message says, as the chat list previews it: its words, or its first photo or file. */
function wordsOf(body: string, files: File[]): string {
  const [first] = files;
  if (body.trim() || !first) return clip(body, WORDS_MAX);
  return isPhoto(first) ? 'Photo' : clip(first.name, WORDS_MAX);
}

/** Tell the others about a message just written. Never throws and never waits: the message is in
 * the chat either way. */
export function tellChat(
  chat: ToldChat,
  body: string,
  files: File[] = [],
  mentioned: Promise<string[]> = Promise.resolve([]),
): void {
  void mentioned
    .catch(() => [])
    .then((found) => {
      const message = { chat, body: wordsOf(body, files), mentioned: new Set(found) };
      const busy = lately.get(chat.id);
      if (!busy) return void send(message);
      for (const who of busy.next?.mentioned ?? []) message.mentioned.add(who);
      busy.next = message;
    });
}

async function send(message: Message): Promise<void> {
  const { id } = message.chat;
  lately.set(id, { next: null, timer: setTimeout(() => again(id), TOGETHER_MS) });
  watchLeaving();
  await deliver(message).catch(() => undefined);
}

function again(id: string): void {
  const next = lately.get(id)?.next;
  lately.delete(id);
  if (next) void send(next);
}

/** The app is being closed or put away: what still waits goes now. */
function watchLeaving(): void {
  if (watching) return;
  watching = true;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'hidden') return;
    for (const [id, { next, timer }] of [...lately]) {
      if (!next) continue;
      clearTimeout(timer);
      again(id);
    }
  });
}

async function deliver({ chat, body, mentioned }: Message): Promise<void> {
  const me = await viewer();
  const others = chat.members.filter((m) => m !== me.agent);
  const name = me.name || 'Someone';
  const notice = {
    category: 'messages',
    title: clip(chat.title ? `${name} · ${chat.title}` : name, 120),
    body,
    link: chatLink(chat.id),
  };
  const by = (kind: 'message' | 'mention', to: string[]) =>
    to.length ? sendNotice(to, { ...notice, kind }) : undefined;
  // One notice each: whoever is mentioned hears only that. Never anyone outside the chat.
  await Promise.all([
    by(
      'message',
      others.filter((m) => !mentioned.has(m)),
    ),
    by(
      'mention',
      others.filter((m) => mentioned.has(m)),
    ),
  ]);
}

/** When a chat last showed on this computer; its own notifications can't be replaced, so one a
 * minute stands for all that is written meanwhile. */
const shownAt = new Map<string, number>();
const QUIET_MS = 60_000;

/** A chat's notice that reached this open app (a computer's), worded here; null for silence. */
export async function chatNoticeHere(
  notice: Notice,
  from: string,
  off: readonly string[],
): Promise<Notice | null> {
  const list = chatList();
  if (!list || !from) return null;
  const person = await personBehind(from);
  if ((await isBlocked(person)) || (await isBlocked(from))) return null;
  const judged = judgeChat(list, notice, person, off);
  if (!judged || Date.now() - (shownAt.get(judged.link) ?? 0) < QUIET_MS) return null;
  shownAt.set(judged.link, Date.now());
  return judged;
}

/** While a chat is on screen its notifications go away, and no new ones come. Returns the stop. */
export function chatInView(chats: string[]): () => void {
  let shown = false;
  const look = (): void => {
    shown = document.visibilityState === 'visible';
    chatsOnScreen(shown ? chats : []);
  };
  look();
  document.addEventListener('visibilitychange', look);
  return () => {
    document.removeEventListener('visibilitychange', look);
    if (shown) chatsOnScreen([]);
  };
}
