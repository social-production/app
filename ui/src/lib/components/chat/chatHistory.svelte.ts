import { tick } from 'svelte';

import type { ChatAttachment, ChatMessage, ChatPlace, OlderMessages } from '#lib/domain/chat.ts';

import { warmPhotos } from './chatWarm.svelte.ts';
import { lookup } from './lookup.ts';

/** A newest page shorter than this is the whole chat (a full one is 200, less a few). */
const MAYBE_MORE = 150;

/** What the history needs of the chat it belongs to (`ChatState`). */
interface Chat {
  messages: ChatMessage[];
  source: {
    older?: (before: ChatPlace) => Promise<OlderMessages>;
    explain: (e: unknown) => string;
  };
  fileUrl: (a: ChatAttachment) => Promise<string>;
  loadNames: (messages: ChatMessage[]) => Promise<void>;
}

const placeOf = (m: ChatMessage): ChatPlace => ({ at: m.createdAt, id: m.id });

/**
 * A chat read back to its first message (ADR 0171). The newest page is read again every few
 * seconds; what came before it is read once, a page at a time, as you scroll up, and stays.
 */
export class ChatHistory {
  /** Something may come before the oldest message shown. */
  more = $state(false);
  loading = $state(false);
  error = $state('');
  /** Older messages that nobody online has right now. */
  missing = $state(0);
  /** You have read back at least one page. */
  read = $state(false);
  /** Set by the log on screen: called just before older messages are drawn, it notes what the
   * reader is looking at and returns what puts it back in place afterwards. */
  hold: (() => () => void) | null = null;
  private next: ChatPlace | null = null;
  /** Counts fresh starts, so a page asked for before one is dropped. */
  private round = 0;

  constructor(private readonly chat: Chat) {}

  /** The newest page joined to what is already shown before it. */
  with(newest: ChatMessage[]): ChatMessage[] {
    const shown = this.chat.messages;
    const [first] = newest;
    const long = newest.length >= MAYBE_MORE;
    if (!first || (!long && !this.read)) {
      this.more = false;
      return newest;
    }
    const ids = lookup(newest.map((m) => m.id));
    // Away for more than a page of new messages: start again from here, or some would be
    // missing in between.
    if (shown.length > 0 && !shown.some((m) => ids.has(m.id))) this.restart();
    else if (shown.length > 0) {
      const before = shown.filter(
        (m) =>
          !ids.has(m.id) &&
          (m.createdAt < first.createdAt || (this.read && m.createdAt === first.createdAt)),
      );
      return [...before, ...newest];
    }
    this.more = !!this.chat.source.older;
    return newest;
  }

  private restart(): void {
    this.round += 1;
    this.next = null;
    this.read = false;
    this.missing = 0;
    this.loading = false;
  }

  /** Read the page before the oldest message shown. */
  load = async (): Promise<void> => {
    const oldest = this.chat.messages[0];
    const older = this.chat.source.older;
    if (!older || !oldest || !this.more || this.loading) return;
    const round = this.round;
    this.loading = true;
    this.error = '';
    try {
      const page = await older(this.next ?? placeOf(oldest));
      // Its photos and names first, so nothing changes under the reader as they arrive.
      const photos = page.messages.flatMap((m) => m.attachments ?? []);
      await Promise.all([
        warmPhotos(this.chat.fileUrl, photos),
        this.chat.loadNames(page.messages).catch(() => undefined),
      ]);
      if (round !== this.round) return;
      const ids = lookup(this.chat.messages.map((m) => m.id));
      this.next = page.next;
      this.more = page.next !== null;
      this.missing += page.missing;
      this.read = true;
      const settle = this.hold?.();
      this.chat.messages = [...page.messages.filter((m) => !ids.has(m.id)), ...this.chat.messages];
      await tick();
      settle?.();
    } catch (e) {
      if (round === this.round) this.error = this.chat.source.explain(e);
    } finally {
      if (round === this.round) this.loading = false;
    }
  };

  /** Your own change to a message, which the newest page no longer reads again. */
  patch(id: string, change: Partial<ChatMessage>): void {
    this.chat.messages = this.chat.messages.map((m) => (m.id === id ? { ...m, ...change } : m));
  }
}
