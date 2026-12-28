/**
 * A private chat's messages told to closed apps (ADR 0199). Anyone can send a notice, so the
 * device judges it: which chat it names, whether that chat is quiet, and whether the sender is in
 * it. `Chats.kt` (Android) and `static/sw-chats.js` (browsers) do the same.
 */
export interface ChatEntry {
  chat: string;
  group: boolean;
  /** A group's name, as this person sees it; empty for a direct chat. */
  title: string;
  /** Muted, left, or turned away (ADR 0133). */
  quiet: boolean;
  people: string[];
}

/** What a device keeps, so it can judge a push with the network out of reach. */
export interface ChatList {
  chats: ChatEntry[];
  names: Record<string, string>;
  words: { message: string; photo: string; hidden: string };
}

export interface ChatNotice {
  kind: string;
  category: string;
  title: string;
  body: string;
  link: string;
}

export const chatLink = (chat: string): string =>
  `/messages?conversation=${encodeURIComponent(chat)}`;

/** Whatever its kind says, a notice that opens a private chat is judged as that chat's. */
export const isChatNotice = (n: Pick<ChatNotice, 'kind' | 'link'>): boolean =>
  n.kind === 'message' || n.link.startsWith('/messages?');

/** The chat a notice names, if it looks like one (`<creator>.<direct|group>.<nonce>`). */
export function chatNamed(link: string): string | null {
  const chat = new URLSearchParams(link.split('?')[1] ?? '').get('conversation') ?? '';
  return /^[\w-]+\.(direct|group)\.[\w-]+$/.test(chat) ? chat : null;
}

/** The category that lets it through, or null: a mention still counts as one when only messages
 * are switched off, and as a message when only comments are. */
export function openCategory(kind: string, off: readonly string[]): string | null {
  const may = kind === 'mention' ? ['messages', 'comments'] : ['messages'];
  return may.find((c) => !off.includes(c)) ?? null;
}

/** How this device shows the notice, or null for silence. The names are the ones this person
 * knows; the text is the sender's only when they are in that chat. */
export function judgeChat(
  list: ChatList,
  notice: ChatNotice,
  person: string,
  off: readonly string[],
): ChatNotice | null {
  const category = openCategory(notice.kind, off);
  if (!category) return null;
  const chat = chatNamed(notice.link);
  const known = list.chats.find((c) => c.chat === chat);
  if (known?.quiet) return null;
  const shown = { kind: 'message', category, link: chat ? chatLink(chat) : '/messages' };
  if (known?.people.includes(person)) {
    const name = list.names[person] || 'Social Production';
    const words = notice.body === 'Photo' ? list.words.photo : notice.body;
    return {
      ...shown,
      title: known.group ? `${name} · ${known.title}` : name,
      body: words || list.words.message,
    };
  }
  // A direct chat has two people. A group may have grown, and a chat may be new, since this
  // device last looked: it says there is a message, never what a stranger wrote.
  if (known && !known.group) return null;
  return { ...shown, title: known?.title || 'Social Production', body: list.words.message };
}
