import type { ChatMessage, ChatPlace, OlderMessages } from './chat.ts';

/** One chat of a conversation (`oneChat.ts`), oldest first. */
export interface ChatPart {
  seed: string;
  /** Who began it after deleting the one before; null for an ordinary chat. */
  freshBy: string | null;
  /** When, in Holochain micros. */
  at: number;
}

interface Reads {
  list: (seed: string) => Promise<ChatMessage[]>;
  older: (seed: string, before: ChatPlace | null, limit?: number) => Promise<OlderMessages>;
}

/** A newest page this long may not be the whole chat (a full one is 200, less a few). */
const MAYBE_MORE = 150;
/** How long an earlier chat's newest page is kept: hardly anything changes there. */
const KEPT_MS = 30_000;

const lineId = (part: number): string => `deleted-${part}`;

/** The messages of a conversation made of several chats, read as if it were one. */
export class JoinedMessages {
  /** The chat each message (or file part) shown is in, by its place in `parts`. */
  private readonly in = new Map<string, number>();
  private kept = new Map<number, { at: number; page: ChatMessage[] }>();

  private readonly parts: ChatPart[];
  private readonly me: string;
  private readonly partner: string;
  private readonly read: Reads;

  constructor(parts: ChatPart[], me: string, partner: string, read: Reads) {
    this.parts = parts;
    this.me = me;
    this.partner = partner;
    this.read = read;
  }

  private seed(part: number): string {
    return this.parts[part]?.seed ?? '';
  }

  /** The chat a message or a file's first part belongs to; the newest when it isn't known. */
  seedOf(id: string): string {
    return this.seed(this.in.get(id) ?? this.parts.length - 1);
  }

  /** Read the earlier chats again: something there changed. */
  changed(): void {
    this.kept.clear();
  }

  private mark(part: number, messages: ChatMessage[]): ChatMessage[] {
    const newest = part === this.parts.length - 1;
    for (const m of messages) {
      this.in.set(m.id, part);
      for (const a of m.attachments ?? []) if (a.chunks[0]) this.in.set(a.chunks[0], part);
    }
    return newest ? messages : messages.map((m) => ({ ...m, earlier: this.seed(part) }));
  }

  /** "… deleted the messages above", at the start of a chat that took another's place. */
  private line(part: number): ChatMessage[] {
    const { freshBy, at } = this.parts[part] ?? {};
    if (!freshBy || (freshBy !== this.me && part === 0)) return [];
    this.in.set(lineId(part), part);
    const line = { id: lineId(part), author: freshBy, body: this.partner, replyTo: null };
    return [{ ...line, createdAt: at ?? 0, kind: 'deleted' }];
  }

  private async page(part: number): Promise<ChatMessage[]> {
    const kept = this.kept.get(part);
    if (kept && Date.now() - kept.at < KEPT_MS) return kept.page;
    const page = this.mark(part, await this.read.list(this.seed(part)));
    if (part < this.parts.length - 1) this.kept.set(part, { at: Date.now(), page });
    return page;
  }

  /** The newest messages, from as many chats as it takes. */
  list = async (): Promise<ChatMessage[]> => {
    let out: ChatMessage[] = [];
    for (let part = this.parts.length - 1; part >= 0; part--) {
      const page = await this.page(part);
      out = [...page, ...out];
      if (page.length >= MAYBE_MORE) return out;
      out = [...this.line(part), ...out];
    }
    return out;
  };

  /** What came before `before`, going on into the chat before when one ends. */
  older = async (before: ChatPlace, limit?: number): Promise<OlderMessages> => {
    const at = this.in.get(before.id) ?? this.parts.length - 1;
    const onLine = before.id === lineId(at);
    const part = onLine ? at - 1 : at;
    if (part < 0) return { messages: [], next: null, missing: 0 };
    const page = await this.read.older(this.seed(part), onLine ? null : before, limit);
    const messages = this.mark(part, page.messages);
    if (page.next) {
      this.in.set(page.next.id, part);
      return { ...page, messages };
    }
    const line = this.line(part);
    const next = part > 0 ? { id: lineId(part), at: this.parts[part]?.at ?? 0 } : null;
    if (next) this.in.set(next.id, part);
    return { messages: [...line, ...messages], next, missing: page.missing };
  };
}
