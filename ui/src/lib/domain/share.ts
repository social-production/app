import { t } from '#lib/i18n/index.ts';
import type { ChatMessage } from './chat.ts';

/** web's utils/share.ts and web-backend's content/shares.py, without the browser parts. */

export interface ShareInput {
  url: string;
  title?: string;
}

/** web's shareTargets: the common places people share to, for browsers without a share sheet. */
export function shareTargets(input: ShareInput): { id: string; label: string; href: string }[] {
  const url = encodeURIComponent(input.url);
  const text = encodeURIComponent(input.title ?? '');
  const both = encodeURIComponent(`${input.title ?? ''} ${input.url}`.trim());
  return [
    { id: 'whatsapp', label: 'WhatsApp', href: `https://wa.me/?text=${both}` },
    { id: 'telegram', label: 'Telegram', href: `https://t.me/share/url?url=${url}&text=${text}` },
    { id: 'email', label: t('Email'), href: `mailto:?subject=${text}&body=${both}` },
    { id: 'x', label: 'X', href: `https://x.com/intent/post?url=${url}&text=${text}` },
    {
      id: 'facebook',
      label: 'Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
    },
  ];
}

/** shares.py `send_share_message`: what lands in the direct chat. */
export function shareMessage(kindLabel: string, title: string, href: string): string {
  // Requests were "help requests" (owner, 2026-11-25); the kind's key keeps the old name.
  const shown = kindLabel === 'help request' ? 'request' : kindLabel;
  // i18n-sent: `sharedSpace` below reads it back, whatever language either person uses.
  return `Shared a ${shown}: ${title}\nOpen ${shown}: ${href}`;
}

/** What web's shares.py sends for each kind it shares: the message's label, the page's path,
 * and the notification it raises (`prj-share`, `evt-share`, `hr-share`, `thread-share`,
 * `post-share`). */
const SHARED = {
  project: { path: 'projects', kind: 'prj-share', mode: 'productive' },
  event: { path: 'events', kind: 'evt-share', mode: 'event' },
  'help request': { path: 'help-requests', kind: 'hr-share', mode: 'help-request' },
  thread: { path: 'threads', kind: 'thread-share', mode: 'thread' },
  post: { path: 'posts', kind: 'post-share', mode: 'post' },
} as const;

type SharedLabel = keyof typeof SHARED;

const SHARE =
  /^Shared a (project|event|help request|request|thread|post): (.+)\nOpen \1: \S*\/([a-z-]+)\/([^\s/?#]+)$/;

/** A space shared in a message, as `shareMessage` wrote it. */
export function sharedSpace(
  body: string,
): { label: SharedLabel; title: string; id: string } | null {
  const [, said, title, path, id] = SHARE.exec(body.trim()) ?? [];
  const label = said === 'request' ? 'help request' : said;
  if (!label || !title || !id) return null;
  const known = SHARED[label as SharedLabel];
  return known.path === path
    ? { label: label as SharedLabel, title, id: decodeURIComponent(id) }
    : null;
}

const SHARED_WITH_YOU: Record<SharedLabel, string> = {
  project: t('A project was shared with you.'),
  event: t('An event was shared with you.'),
  'help request': t('A request was shared with you.'),
  thread: t('A thread was shared with you.'),
  post: t('A post was shared with you.'),
};

/** shares.py's notification bodies: projects and events name themselves. */
function shareBody(label: SharedLabel, title: string): string {
  return label === 'project' || label === 'event'
    ? t('{title} was shared with you.', { title })
    : SHARED_WITH_YOU[label];
}

/**
 * shares.py's share notifications, derived from the share messages someone else sent you in a
 * direct chat (ADR 0067): web sends the message and the notification together.
 */
export function shareNotifications(seed: string, messages: ChatMessage[], me: string) {
  return messages.flatMap((m) => {
    const shared = m.author === me || (m.kind ?? 'text') !== 'text' ? null : sharedSpace(m.body);
    if (!shared) return [];
    const { kind, mode } = SHARED[shared.label];
    return [
      {
        id: `${kind}:${m.id}`,
        kind,
        subject: 'project' as const,
        seed,
        projectMode: mode,
        actor: m.author,
        title: shared.title,
        body: shareBody(shared.label, shared.title),
        lead: null,
        target: { space: shared.id },
        createdAt: m.createdAt,
      },
    ];
  });
}
