import { chatTurnedAway } from '#lib/domain/blocks.ts';
import type { ChatEntry, ChatList } from '#lib/domain/chatNotices.ts';
import type { ChatSummary } from '#lib/domain/messages.ts';
import { joinChats, seedsOf } from '#lib/domain/oneChat.ts';
import { saveChats } from '#lib/holo/index.ts';
import { t } from '#lib/i18n/index.ts';

import { blockedNow, blockedSince } from './blocks.ts';
import { knownName } from './nameBook.ts';
import { myAgent, namesOf } from './people.ts';

/**
 * Your private chats, written down for when the app is closed (ADR 0199): who is in each, and
 * which stay quiet. A message's push is judged by it (`domain/chatNotices.ts`). It follows whatever
 * the app reads anyway, the chat list or the unread count, so it costs no reads of its own but the
 * names of people it hasn't met.
 */
const KEY = 'sp_chat_list';

interface Kept {
  me: string;
  chats: ChatEntry[];
  names: Record<string, string>;
}

/** Null until it was read back from the last run, or written in this one. */
let kept: Kept | null = null;
/** Names read in this run; someone may have renamed themselves since the last one. */
const fresh = new Set<string>();
let written = '';
let tail: Promise<void> = Promise.resolve();

function readBack(me: string): Kept {
  if (kept?.me === me) return kept;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Kept | null;
    if (saved?.me === me) return (kept = saved);
  } catch {
    // Nothing usable was kept: the chats just read make the list.
  }
  return (kept = { me, chats: [], names: {} });
}

function entriesOf(
  read: ChatSummary[],
  me: string,
  blocked: Map<string, number>,
): Map<string, ChatEntry> {
  const out = new Map<string, ChatEntry>();
  for (const c of joinChats(read, me)) {
    const quiet = c.muted || !c.member || chatTurnedAway(c, me, blocked);
    const group = c.kind === 'group';
    const title = group ? c.title?.trim() || t('Group chat') : '';
    const people = c.members.filter((m) => m !== me);
    // A chat that goes on from a deleted one counts for both addresses (ADR 0197).
    for (const chat of seedsOf(c)) out.set(chat, { chat, group, title, quiet, people });
  }
  return out;
}

async function follow(read: ChatSummary[], all: string[]): Promise<void> {
  const me = await myAgent();
  const before = readBack(me);
  // Without the list of blocks nobody new is let in: the last list stands.
  await blockedNow();
  const now = entriesOf(read, me, await blockedSince());
  const old = new Map(before.chats.map((c) => [c.chat, c]));
  // A chat that didn't answer this time stays as it was.
  const chats = all.flatMap((seed) => now.get(seed) ?? old.get(seed) ?? []);
  const people = [...new Set(chats.flatMap((c) => c.people))];
  const unmet = people.filter((p) => !fresh.has(p));
  const found = unmet.length
    ? await namesOf(unmet).catch(() => ({}) as Record<string, string>)
    : {};
  const names: Record<string, string> = {};
  for (const p of people) {
    if (found[p]) fresh.add(p);
    names[p] = found[p] ?? before.names[p] ?? knownName(p) ?? t('Someone');
  }
  kept = { me, chats, names };
  await write();
}

async function write(): Promise<void> {
  const list = chatList();
  const text = JSON.stringify(list);
  if (!list || text === written) return;
  if (await saveChats(list)) written = text;
  try {
    localStorage.setItem(KEY, JSON.stringify(kept));
  } catch {
    // Storage refused: the chats are read again at the next start.
  }
}

/** The list as this run knows it, for a notice that reaches the open app. */
export function chatList(): ChatList | null {
  if (!kept) return null;
  const words = {
    message: t('New message'),
    photo: t('Photo'),
    hidden: t('Something new is waiting for you.'),
  };
  return { chats: kept.chats, names: kept.names, words };
}

/** Chats were just read. `all`: the address of every chat there is, answered or not. */
export function noteChats(read: ChatSummary[], all: string[]): void {
  tail = tail.then(() => follow(read, all)).catch(() => undefined);
}

/** Write the list again if the last time found nothing to keep it for (push was off). */
export function keepChats(): void {
  tail = tail.then(write).catch(() => undefined);
}

/** Signed out: this device knows nobody's chats. */
export async function forgetChats(): Promise<void> {
  kept = null;
  fresh.clear();
  written = '';
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing was kept either.
  }
  await saveChats(null);
}
