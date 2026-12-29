import { t } from '#lib/i18n/index.ts';
import { startVisibilityPoll } from '#lib/components/actions/visibilityPoll.ts';
import { nameIn } from '#lib/domain/people.ts';
import type {
  ChatAttachment,
  ChatLine,
  ChatMessage,
  ChatPlace,
  OlderMessages,
} from '#lib/domain/chat.ts';

import { ChatHistory } from './chatHistory.svelte.ts';
import { lookup } from './lookup.ts';

/** Where a chat's messages come from: a project chat, or a direct or group chat. Features
 * pass services in, since components don't call them. */
export interface ChatSource {
  list: () => Promise<ChatMessage[]>;
  /** What came before `before` (ADR 0171); unset where a chat has no history to read. */
  older?: (before: ChatPlace) => Promise<OlderMessages>;
  /** `files` stays empty where the chat has no attachments (`file` unset). */
  post: (body: string, replyTo: string | null, files: File[]) => Promise<unknown>;
  /** Direct and group chats (ADR 0049): an attachment's bytes. */
  file?: (attachment: ChatAttachment) => Promise<Blob>;
  remove: (id: string) => Promise<void>;
  /** Direct and group chats only (web's conversationActions): edit your own, pin. */
  edit?: (id: string, body: string) => Promise<void>;
  /** Set a message pinned or not. */
  pin?: (id: string, pinned: boolean) => Promise<void>;
  /** The viewer: their key, name, and whether their account is paused. */
  viewer: () => Promise<{ agent: string; name: string; paused: boolean }>;
  /** Display names for these agents, each given to `show` as it comes. */
  names: (agents: string[], show: (agent: string, name: string) => void) => Promise<void>;
  explain: (e: unknown) => string;
  /** Called after each load that brought something. `theirs`: some of it is from someone else
   * (a direct or group chat then marks itself read; your own message leaves nothing to mark). */
  seen?: (theirs: boolean) => void;
}

interface Pending {
  id: string;
  body: string;
  replyTo: ChatLine | null;
  at: number;
  attachments: ChatAttachment[];
}

/**
 * One chat's state (web's ProjectChatTab and MessagesPage threads): the newest page from the
 * zome, whatever you scrolled back to, copies of messages being sent, and polling while it is open (ADR 0038: 5 s open,
 * 45 s otherwise).
 */
export class ChatState {
  messages = $state<ChatMessage[]>([]);
  pending = $state<Pending[]>([]);
  names = $state<Record<string, string>>({});
  me = $state('');
  paused = $state(false);
  /** Until the first load, an empty chat means "still loading", not "no messages". */
  loaded = $state(false);
  error = $state('');
  /** Reading further back, as you scroll up (ADR 0171). */
  readonly history = new ChatHistory(this);
  private stop: (() => void) | undefined;
  /** Object URLs of attachments read so far, by their first part (they never change). Not
   * state: bubbles await the URL rather than re-render on it. */
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- a cache, not shown state
  private readonly files = new Map<string, Promise<string>>();
  /** Who the viewer is: a copy being sent carries their key (and links to their profile). */
  private ready: Promise<void> = Promise.resolve();
  private unknown = false;

  constructor(
    readonly source: ChatSource,
    known: Record<string, string>,
  ) {
    this.names = { ...known };
  }

  lines: ChatLine[] = $derived([
    ...this.messages.map((m) => this.line(m)),
    ...this.pending.map((p) => this.pendingLine(p)),
  ]);

  private nameOf(agent: string | null): string {
    return agent ? nameIn(this.names, agent) : t('Message');
  }

  private line(m: ChatMessage): ChatLine {
    const quote = m.replyTo;
    return {
      id: m.id,
      author: m.author,
      authorName: this.nameOf(m.author),
      // The line where a chat was deleted names the other person.
      body: m.kind === 'deleted' ? this.nameOf(m.body) : m.body,
      createdAt: m.createdAt / 1000,
      own: m.author === this.me,
      pending: false,
      replyToId: quote?.id ?? null,
      replyAuthor: quote ? this.nameOf(quote.author) : null,
      // web keeps a deleted original's place as "Deleted message".
      replyPreview: quote ? (quote.deleted ? t('Deleted message') : quote.preview) : null,
      kind: m.kind ?? 'text',
      edited: m.edited ?? false,
      pinned: m.pinned ?? false,
      attachments: m.attachments ?? [],
      call: m.call ?? null,
      earlier: m.earlier,
    };
  }

  private pendingLine(p: Pending): ChatLine {
    return {
      id: p.id,
      author: this.me,
      authorName: this.nameOf(this.me),
      body: p.body,
      createdAt: p.at,
      own: true,
      pending: true,
      replyToId: p.replyTo?.id ?? null,
      replyAuthor: p.replyTo?.authorName ?? null,
      replyPreview: p.replyTo ? p.replyTo.body.slice(0, 120) : null,
      kind: 'text',
      edited: false,
      pinned: false,
      attachments: p.attachments,
      call: null,
    };
  }

  /** Whether this chat takes photos and files (web's `allowAttachments`). */
  get attachable(): boolean {
    return !!this.source.file;
  }

  /** A URL for the attachment's bytes, read once per chat view; a failed read is retried. */
  fileUrl = (a: ChatAttachment): Promise<string> => {
    if (a.localUrl) return Promise.resolve(a.localUrl);
    const key = a.chunks[0] ?? '';
    const known = this.files.get(key);
    if (known) return known;
    const loading = (async () => {
      if (!this.source.file) throw new Error(t('No files here'));
      return URL.createObjectURL(await this.source.file(a));
    })();
    this.files.set(key, loading);
    loading.catch(() => this.files.delete(key));
    return loading;
  };

  /** Load now and keep polling; `isActive` says whether the chat tab is showing. */
  start(isActive: () => boolean): void {
    if (this.stop) return;
    this.stop = startVisibilityPoll(() => this.refresh(), {
      activeMs: 5_000,
      idleMs: 45_000,
      isActive,
    });
    this.ready = this.whoAmI();
    void this.refresh();
  }

  dispose(): void {
    this.stop?.();
    this.stop = undefined;
    for (const url of this.files.values()) void url.then(URL.revokeObjectURL, () => undefined);
    this.files.clear();
  }

  private async whoAmI(): Promise<void> {
    try {
      const viewer = await this.source.viewer();
      this.me = viewer.agent;
      this.names = {
        ...this.names,
        [this.me]: viewer.name === 'Unnamed' ? t('Unnamed') : viewer.name,
      };
      this.paused = viewer.paused;
    } catch {
      this.unknown = true; // Asked again with the next refresh.
    }
  }

  async refresh(): Promise<void> {
    if (this.unknown) {
      this.unknown = false;
      this.ready = this.whoAmI();
    }
    try {
      const newest = this.messages.at(-1)?.id;
      const known = lookup(this.messages.map((m) => m.id));
      const messages = this.history.with(await this.source.list());
      // Who wrote what is known before it shows (ADR 0205).
      await Promise.all([this.loadNames(messages), this.ready]);
      this.messages = messages;
      this.loaded = true;
      const theirs = this.messages.some((m) => m.author !== this.me && !known.has(m.id));
      if (theirs || this.messages.at(-1)?.id !== newest) this.source.seen?.(theirs);
    } catch {
      // Keep what is shown until the next successful refresh.
    }
  }

  async loadNames(messages: ChatMessage[]): Promise<void> {
    const agents = messages.flatMap((m) => [m.author, m.replyTo?.author ?? null]);
    const missing = agents.filter(
      (a, i): a is string => !!a && agents.indexOf(a) === i && !(a in this.names),
    );
    if (missing.length === 0) return;
    await this.source.names(missing, (agent, name) => (this.names[agent] = name));
  }

  /** Show a copy at once, write it, then reload; a failure removes the copy and keeps the draft. */
  async send(body: string, replyToId: string | null, files: File[] = []): Promise<void> {
    if (!this.me) await this.ready;
    const replyTo = this.lines.find((l) => l.id === replyToId) ?? null;
    const attachments = files.map(localAttachment);
    const at = Date.now();
    const copy: Pending = { id: `pending-${crypto.randomUUID()}`, body, replyTo, at, attachments };
    this.pending = [...this.pending, copy];
    this.error = '';
    try {
      await this.source.post(body, replyToId, files);
      await this.refresh();
    } catch (e) {
      this.error = this.source.explain(e);
      throw e;
    } finally {
      this.pending = this.pending.filter((p) => p.id !== copy.id);
      for (const a of attachments) if (a.localUrl) URL.revokeObjectURL(a.localUrl);
    }
  }

  /** web's editConversationMessage: throws (keeping the draft) when it fails. */
  async edit(id: string, body: string): Promise<void> {
    this.error = '';
    try {
      await this.source.edit?.(id, body);
    } catch (e) {
      this.error = this.source.explain(e) || t('Could not edit message');
      throw e;
    }
    this.history.patch(id, { body: body.trim(), edited: true });
    await this.refresh();
  }

  /** web's toggleConversationPin: `pinned` is the message's current state, so this flips it. */
  async pin(id: string, pinned: boolean): Promise<void> {
    this.error = '';
    try {
      await this.source.pin?.(id, !pinned);
      this.history.patch(id, { pinned: !pinned });
    } catch (e) {
      this.error = this.source.explain(e) || t('Could not update the pin');
    }
    await this.refresh();
  }

  async remove(id: string): Promise<void> {
    this.error = '';
    try {
      await this.source.remove(id);
      this.messages = this.messages.filter((m) => m.id !== id);
    } catch {
      this.error = t('Could not delete that message');
    }
    await this.refresh();
  }
}

/** A file being sent, as its copy shows it: photos from this device's bytes. */
function localAttachment(file: File): ChatAttachment {
  const kind = /^image\/(jpeg|png|webp)$/.test(file.type) ? 'image' : 'file';
  return {
    kind,
    name: file.name,
    mime: file.type,
    size: file.size,
    chunks: [],
    ...(kind === 'image' ? { localUrl: URL.createObjectURL(file) } : {}),
  };
}
