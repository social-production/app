import { t } from '#lib/i18n/index.ts';
import { mentionsOf, type ChatMessage } from './chat.ts';
import type { FollowView } from './follows.ts';
import type { Proposal } from './governance.ts';
import type { CharterMode } from './projects.ts';

/**
 * In-app notifications (web's NotificationItem, ADR 0046). Nothing is stored: each device
 * derives them from the projects opened on its node, the kinds web-backend creates for what
 * the app has so far: phase votes (`prj-phase-vote`), phase changes (`prj-phase-done`), chat
 * replies (`reply`), @mentions in project, direct and group chats (`mention`, ADR 0047) and
 * follows (`new-follower`, `follow-request`, `follow-accepted`, ADR 0054) and activities
 * (`prj-activity`, `prj-role-suggest`, `prj-role-taken`, ADR 0056) and shared help requests
 * (`hr-share`, `domain/share.ts`) and plans taking the lead (`prj-plan-lead`, `evt-plan-lead`,
 * `domain/planLeadNotifications.ts`) and approved pull requests (`pr-approved`, ADR 0086).
 * Times are Holochain micros.
 */
export type NotificationKind =
  | 'prj-phase-vote'
  | 'prj-phase-done'
  | 'reply'
  | 'mention'
  | 'new-follower'
  | 'follow-request'
  | 'follow-accepted'
  | 'prj-activity'
  | 'prj-role-suggest'
  | 'prj-role-taken'
  | 'evt-invite'
  | 'community-invite'
  | 'hr-share'
  | 'prj-share'
  | 'evt-share'
  | 'thread-share'
  | 'post-share'
  | 'prj-plan-lead'
  | 'evt-plan-lead'
  | 'prj-removed'
  | 'bot-review'
  | 'bot-review-result'
  | 'bot-review-vote'
  | 'svc-request'
  | 'pr-approved';

export interface NotificationItem {
  id: string;
  kind: NotificationKind;
  /** web's subject: a project, a direct or group chat (web's "Thread" card), a person, or
   * an invite waiting under Invites (web's `href: /invites`). */
  subject: 'project' | 'thread' | 'profile' | 'invites' | 'account';
  /** The project's or chat's network seed (empty for follows); a project's page is found by
   *  seed on opening. */
  seed: string;
  /** Projects only. */
  projectMode: CharterMode | null;
  actor: string;
  title: string;
  body: string;
  /** Replies: web's "Replied to your comment" / "Replied to your project" lead. */
  lead: string | null;
  /** Where the card goes on the project page (web's href query). */
  target:
    | { tab: 'chat'; comment: string }
    /** web's `?open=vote&voteKind=…`: a phase vote, or a pull request's merge (`pr-approved`). */
    | { open: 'vote'; voteTarget: string; voteKind?: 'phase_change' | 'pull_request_merge' }
    | { conversation: string }
    | { activity: string }
    /** A shared project, event, help request, thread or post (by `projectMode`). */
    | { space: string }
    /** web's `href: "/"` (a removed project, which has no page). */
    | { home: true }
    /** A bot review card (web's `href: /profile/<username>`, ADR 0074). */
    | { profile: string }
    /** A service request (`svc-request`, ADR 0076): its service's page opens the request. */
    | { request: { project: string; id: string } }
    | null;
  createdAt: number;
  isUnread: boolean;
}

/** What one project gives the list. */
export interface ProjectActivity {
  seed: string;
  title: string;
  mode: CharterMode;
  creator: string;
  amMember: boolean;
  phaseLabel: (id: string) => string;
  proposals: Proposal[];
  messages: ChatMessage[];
}

type Unread = Omit<NotificationItem, 'isUnread'>;

/**
 * Everything one project notifies `me` (whose username is `myName`) of, as web-backend would
 * have sent it.
 */
export function projectNotifications(p: ProjectActivity, me: string, myName: string): Unread[] {
  const base = { subject: 'project' as const, seed: p.seed, projectMode: p.mode };
  const out: Unread[] = [];
  if (p.amMember) {
    for (const v of p.proposals) {
      if (v.author === me) continue;
      // phase_requests.py: the other members get "Vote on advancing to …" when a move opens.
      if ('Phase' in v.kind) {
        out.push({
          ...base,
          id: `vote:${v.id}`,
          kind: 'prj-phase-vote',
          actor: v.author,
          title: p.title,
          body: t('Vote on advancing to {phase}.', { phase: p.phaseLabel(v.kind.Phase.to) }),
          lead: null,
          target: { open: 'vote', voteTarget: v.id },
          createdAt: v.createdAt,
        });
      }
      // …and "The project phase changed to …" once a move or a return passes.
      const to = 'Phase' in v.kind ? v.kind.Phase.to : 'Return' in v.kind ? v.kind.Return.to : null;
      if (to !== null && v.status === 'Passed' && v.closedAt !== null) {
        out.push({
          ...base,
          id: `phase:${v.id}`,
          kind: 'prj-phase-done',
          actor: v.author,
          title: t('Project phase change executed'),
          body: t('The project phase changed to {phase}.', { phase: p.phaseLabel(to) }),
          lead: null,
          target: null,
          createdAt: v.closedAt,
        });
      }
    }
  }
  return [...out, ...chatNotifications(p, me, myName)];
}

/** Chat replies and @mentions (governance.py `_notify_comment_recipients`). */
/** The owner's reply lead names what they started (a thread isn't a "project"). */
const OWN_LEAD: Partial<Record<CharterMode, string>> = {
  thread: t('Replied to your thread'),
  post: t('Replied to your post'),
  event: t('Replied to your event'),
  'help-request': t('Replied to your request'),
  proposal: t('Replied to your proposal'),
};

function chatNotifications(p: ProjectActivity, me: string, myName: string): Unread[] {
  const base = { subject: 'project' as const, seed: p.seed, projectMode: p.mode };
  const out: Unread[] = [];
  const mentionName = myName.toLowerCase();
  for (const m of p.messages) {
    if (m.author === me || (m.kind ?? 'text') !== 'text') continue;
    // governance.py: "@name" pings that person, as well as any reply notice.
    if (mentionName && mentionsOf(m.body).includes(mentionName)) {
      out.push({
        ...base,
        id: `mention:${m.id}`,
        kind: 'mention',
        actor: m.author,
        title: p.title,
        body: t('You were mentioned.'),
        lead: null,
        target: { tab: 'chat', comment: m.id },
        createdAt: m.createdAt,
      });
    }
    // governance.py `_notify_comment_recipients`: the replied-to author, else the owner.
    const lead =
      m.replyTo?.author === me
        ? t('Replied to your comment')
        : p.creator === me
          ? (OWN_LEAD[p.mode] ?? t('Replied to your project'))
          : null;
    if (!lead) continue;
    out.push({
      ...base,
      id: `reply:${m.id}`,
      kind: 'reply',
      actor: m.author,
      title: p.title,
      body: m.body.trim(),
      lead,
      target: { tab: 'chat', comment: m.id },
      createdAt: m.createdAt,
    });
  }
  return out;
}

/** What one direct or group chat gives the list. */
export interface ChatActivity {
  seed: string;
  /** A group's name; `null` for a direct chat or an unnamed group. */
  title: string | null;
  messages: ChatMessage[];
  /** Display names of the messages' authors. */
  names: Record<string, string>;
}

/** messaging.py `_notify_chat_mentions`: "@name" in a chat you're in pings you. */
export function chatMentionNotifications(c: ChatActivity, me: string, myName: string): Unread[] {
  const name = myName.toLowerCase();

  return c.messages
    .filter(
      (m) =>
        m.author !== me &&
        (m.kind ?? 'text') === 'text' &&
        !!name &&
        mentionsOf(m.body).includes(name),
    )
    .map((m) => ({
      id: `mention:${m.id}`,
      kind: 'mention' as const,
      subject: 'thread' as const,
      seed: c.seed,
      projectMode: null,
      actor: m.author,
      title: c.title ?? t('Chat'),
      body: c.title
        ? t('{name} mentioned you in {title}.', {
            name: c.names[m.author] ?? t('Someone'),
            title: c.title,
          })
        : t('{name} mentioned you in a chat.', { name: c.names[m.author] ?? t('Someone') }),
      lead: null,
      target: { conversation: c.seed },
      createdAt: m.createdAt,
    }));
}

/** users.py: "New follower" / "Follow request" for your followers, and "Follow request
 *  accepted" for people who accepted yours. Cards open the other person's profile. */
export function followNotifications(mine: FollowView): Unread[] {
  const base = { subject: 'profile' as const, seed: '', projectMode: null, lead: null };
  const followers = mine.followers.map((r) => ({
    ...base,
    id: `follow:${r.agent}:${r.since}`,
    kind: r.status === 'pending' ? ('follow-request' as const) : ('new-follower' as const),
    actor: r.agent,
    title: r.status === 'pending' ? t('Follow request') : t('New follower'),
    body: r.status === 'pending' ? t('requested to follow you.') : t('started following you.'),
    target: null,
    // A request someone accepted later stays where it arrived.
    createdAt: r.since,
  }));
  const accepted = mine.following.flatMap((r) =>
    r.acceptedAt === null
      ? []
      : [
          {
            ...base,
            id: `follow-accepted:${r.agent}:${r.acceptedAt}`,
            kind: 'follow-accepted' as const,
            actor: r.agent,
            title: t('Follow request accepted'),
            body: t('accepted your follow request.'),
            target: null,
            createdAt: r.acceptedAt,
          },
        ],
  );
  return [...followers, ...accepted];
}

/** A follow request you just answered: an accepted one is a new follower, a declined one is gone. */
export const answered = (item: NotificationItem, accept: boolean): NotificationItem[] =>
  accept
    ? [
        {
          ...item,
          kind: 'new-follower',
          title: t('New follower'),
          body: t('started following you.'),
          isUnread: false,
        },
      ]
    : [];

/** What this device has read: everything up to `all`, plus single cards read since. */
export interface ReadMarks {
  all: number;
  ids: string[];
}

/** Newest first, each marked read or unread. */
export function withReadMarks(items: Unread[], marks: ReadMarks): NotificationItem[] {
  return items
    .map((n) => ({ ...n, isUnread: n.createdAt > marks.all && !marks.ids.includes(n.id) }))
    .sort((a, b) => b.createdAt - a.createdAt);
}

/** Read one card; ids at or before `all` are dropped, so the list stays short. */
export function markRead(marks: ReadMarks, item: { id: string }, items: Unread[]): ReadMarks {
  const after = new Set(items.filter((n) => n.createdAt > marks.all).map((n) => n.id));
  return {
    all: marks.all,
    ids: [...new Set([...marks.ids, item.id])].filter((id) => after.has(id)),
  };
}
