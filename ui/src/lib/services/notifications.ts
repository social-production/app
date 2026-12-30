import { t } from '#lib/i18n/index.ts';
import { blockedSet } from './blocks.ts';
import {
  markRead,
  chatMentionNotifications,
  followNotifications,
  projectNotifications,
  withReadMarks,
  type NotificationItem,
  type ReadMarks,
} from '#lib/domain/notifications.ts';
import type { NotificationCategory } from '#lib/domain/notificationCategories.ts';
import { inviteNotifications } from '#lib/domain/inviteNotifications.ts';
import { planLeadNotifications } from '#lib/domain/planLeadNotifications.ts';
import { removedNotifications } from '#lib/domain/removedNotifications.ts';
import { isSoftwareProject } from '#lib/domain/software.ts';
import { prApprovedNotifications } from '#lib/domain/softwareNotifications.ts';
import { requestNotifications } from '#lib/domain/requestNotifications.ts';
import { botReviewNotifications } from '#lib/domain/botReviewNotifications.ts';
import { VISIBLE } from '#lib/domain/moderation.ts';
import { urgentNotifications } from '#lib/domain/urgent.ts';
import { activityNotifications } from '#lib/domain/activityNotifications.ts';
import { shareNotifications } from '#lib/domain/share.ts';
import type { CharterMode } from '#lib/domain/projects.ts';
import {
  callCell,
  commonsCell,
  hashToString,
  projectCell,
  type AgentPubKey,
} from '#lib/holo/index.ts';

import { listActivities } from './activities.ts';
import { myBotNotices, voteAskNotices } from './botReview.ts';
import { pendingInvites } from './events.ts';
import { listMessages } from './chat.ts';
import { getModeration } from './moderation.ts';
import { followView } from './follows.ts';
import { chatSummary, listChatMessages, myChats } from './messages.ts';
import { listProposals, planLeadChanges } from './governance.ts';
import { myAgent, namesOf, viewer } from './people.ts';
import { latestFirst } from '#lib/holo/quiet.ts';
import { newestFirst, type Newest } from './newestFirst.ts';
import { myServiceRequests } from './serviceRequests.ts';
import { listingIdOf, myProjectSeeds } from './projects.ts';
import { loadSoftware } from './software.ts';
import { glanceEach, type GlanceRead } from '#lib/holo/glance.ts';
import { urgentReports } from './urgent.ts';
import { inBackground, readingBehind } from '#lib/holo/priority.ts';

/** What the bell reads of each project, fetched together first (ADR 0163). */
const BELL_READS: GlanceRead[] = [
  ['project', 'get_project'],
  ['governance', 'list_proposals'],
  ['governance', 'asset_decisions'],
  ['discussion', 'list_messages'],
  ['activities', 'list_activities'],
  ['discussion', 'moderation'],
];

/** The part of `get_project` notifications read. */
interface GlanceWire {
  creator: AgentPubKey;
  charter: { title: string; mode: CharterMode; subtype: string } | null;
  am_member: boolean;
  /** When this person joined (µs); older happenings aren't theirs to be told about. */
  my_joined_at?: number | null;
  members: AgentPubKey[];
  phases: { id: string; label: string }[];
}

/**
 * web's notifications list, derived on this device (ADR 0046) from the projects this person
 * is in, as the Public tab is (ADR 0044, 0065). Categories switched `off` aren't read at all
 * where that saves calls (plan leads).
 */
export async function myNotifications(
  off: NotificationCategory[] = [],
  /** For the Notifications page itself: it waits for nothing in the background, and reads only as
   * many projects as the first screenful needs. */
  page = false,
): Promise<{
  items: NotificationItem[];
  /** Older ones (before this, µs) weren't all read; 0 when they were. */
  since: number;
}> {
  const planLeads = !off.includes('plan_leading');
  const prs = !off.includes('votes_needed');
  const order = page ? latestFirst(commonsCell()) : Promise.resolve(null);
  const blocking = blockedSet();
  blocking.catch(() => undefined);
  const [{ agent: me, name }, seeds, chats] = await Promise.all([
    viewer(),
    myProjectSeeds(),
    myChats(),
  ]);
  // For the bell, a few spaces at a time after the page you're on (ADR 0161, 0163).
  const gate = page ? atOnce : inBackground;
  const behind = page ? <T>(_: string, task: () => Promise<T>) => task() : readingBehind;
  const reads = planLeads
    ? [...BELL_READS, ['governance', 'plan_lead_changes'] as const]
    : BELL_READS;
  const some = (of: string[]) =>
    glanceEach(of, reads, gate, (seed) => fromProject(seed, me, name, { planLeads, prs }), page);
  const dates = (r: PromiseSettledResult<Space>) =>
    r.status === 'fulfilled' ? r.value.items.map((i) => i.createdAt) : [];
  const newest = page ? newestFirst(seeds, some, dates, order) : some(seeds).then(whole);
  const direct = Promise.allSettled(
    chats.map((c) => gate(() => behind(c.seed, () => fromChat(c.seed, c.at, me, name)))),
  );
  const spaces = Promise.all([newest.then((n) => n.found), direct]).then((all) =>
    all.flat().flatMap((r) => (r.status === 'fulfilled' ? [r.value] : [])),
  );
  const settled = await Promise.allSettled([
    spaces.then((all) => all.flatMap((s) => s.items)),
    followView(me).then(followNotifications),
    pendingInvites().then(inviteNotifications),
    fromBotReviews(me, off, sharedPeople(spaces)),
    myServiceRequests().then((r) => requestNotifications(r, me)),
    urgentReports().then(urgentNotifications),
  ]);
  // Nothing from people you blocked (ADR 0133).
  const blocked = await blocking;
  const { since } = await newest;
  const all = settled
    .flatMap((r) => (r.status === 'fulfilled' ? r.value : []))
    .filter((n) => !blocked.has(n.actor) && n.createdAt >= since);
  return { items: withReadMarks(all, marksOf(me)), since };
}

const whole = <T>(found: T[]): Newest<T> => ({ found, since: 0 });

const atOnce = <T>(task: () => Promise<T>): Promise<T> => task();

/** A project's or chat's cards, and its members (for `bot-review-vote`). */
interface Space {
  items: Unread[];
  people: string[];
}

type Unread = Omit<NotificationItem, 'isUnread'>;

/** Everyone in the projects and chats read for cards, once each. */
async function sharedPeople(spaces: Promise<Space[]>): Promise<string[]> {
  return [...new Set((await spaces).flatMap((s) => s.people))];
}

/** Reads a switched-off category would only drop: plan leads, approved pull requests. */
interface Reads {
  planLeads: boolean;
  prs: boolean;
}

async function fromProject(seed: string, me: string, myName: string, reads: Reads): Promise<Space> {
  const cell = await projectCell(seed, 'Project');
  const [project, proposals, messages, activities, leads, moderation] = await Promise.all([
    callCell<GlanceWire | null>(cell, 'project', 'get_project'),
    listProposals({ seed }),
    listMessages({ seed }),
    listActivities({ seed }).catch(() => []),
    reads.planLeads ? planLeadChanges({ seed }).catch(() => []) : [],
    getModeration({ seed }).catch(() => VISIBLE),
  ]);
  if (!project?.charter) return { items: [], people: [] };
  const software =
    reads.prs && isSoftwareProject(project.charter)
      ? await loadSoftware({ seed }).catch(() => null)
      : null;
  const labels = new Map(project.phases.map((p) => [p.id, p.label]));
  const glance = {
    seed,
    title: project.charter.title,
    mode: project.charter.mode,
    creator: hashToString(project.creator),
    amMember: project.am_member,
    phaseLabel: (id: string) => t(labels.get(id) ?? id),
    proposals,
    messages,
  };
  // Role-taken cards name whoever took a role in one of your activities.
  const takers = activities.flatMap((a) =>
    a.author === me ? a.roles.flatMap((r) => r.people) : [],
  );
  const names = takers.length ? await namesOf([...new Set(takers)]) : {};
  const holdsRole = activities.some((a) => a.roles.some((r) => r.people.includes(me)));
  const involved = project.am_member || holdsRole;
  // Joining doesn't bring in everything from before (owner, 2026-11-23): only what happened
  // since. Someone holding a role without joining keeps every card about it.
  const since = project.am_member ? (project.my_joined_at ?? 0) : 0;
  const items = [
    ...removedNotifications({ ...glance, involved }, moderation),
    ...projectNotifications(glance, me, myName),
    ...activityNotifications(glance, activities, me, names),
    ...planLeadNotifications(glance, leads, me),
    ...(software ? prApprovedNotifications(glance, software, me) : []),
  ].filter((item) => item.createdAt >= since);
  return { items, people: project.am_member ? project.members.map(hashToString) : [] };
}

/** web's bot review cards (ADR 0074), with `bot-review-vote` for the people you share a project
 * or chat with (web also counts communities and channels; the device reads only these). */
async function fromBotReviews(me: string, off: NotificationCategory[], shared: Promise<string[]>) {
  if (off.includes('votes_needed')) return [];
  const [own, asks] = await Promise.all([
    myBotNotices(),
    shared.then(voteAskNotices).catch(() => []),
  ]);
  const notices = [...own, ...asks];
  if (notices.length === 0) return [];
  const names = await namesOf([...new Set(notices.map((n) => n.account))]);
  return botReviewNotifications(notices, me, names);
}

/** Mentions in a direct or group chat you're still in (web notifies only its members), and
 * spaces shared with you in a direct one. */
async function fromChat(seed: string, at: number, me: string, myName: string): Promise<Space> {
  const [summary, messages] = await Promise.all([chatSummary(seed, at), listChatMessages(seed)]);
  if (!summary.member) return { items: [], people: [] };
  const people = summary.members;
  const shares = summary.kind === 'direct' ? shareNotifications(seed, messages, me) : [];
  const found = chatMentionNotifications(
    { seed, title: summary.title, messages, names: {} },
    me,
    myName,
  );
  if (found.length === 0) return { items: shares, people };
  const names = await namesOf([...new Set(found.map((n) => n.actor))]);
  const items = [
    ...shares,
    ...chatMentionNotifications({ seed, title: summary.title, messages, names }, me, myName),
  ];
  return { items, people };
}

/** Read one card (web's "Mark read"). */
export async function markNotificationRead(item: NotificationItem, all: NotificationItem[]) {
  const me = await myAgent();
  saveMarks(me, markRead(marksOf(me), item, all));
}

/** web's "Mark all read": everything up to the newest card. */
export async function markAllNotificationsRead(all: NotificationItem[]): Promise<void> {
  const me = await myAgent();
  const marks = marksOf(me);
  const newest = Math.max(marks.all, ...all.map((n) => n.createdAt));
  // Pressed before the list loaded, it must not forget the cards already read one by one.
  saveMarks(me, { all: newest, ids: newest === marks.all ? marks.ids : [] });
}

/**
 * Read marks live in the browser per person, like the Public tab's (ADR 0044). The first look
 * on a device counts everything before it as read: web only notified the people who were
 * members when something happened, which a device can't tell for the past.
 */
const marksKey = (me: string): string => `sp.notificationsRead.${me}`;

function marksOf(me: string): ReadMarks {
  try {
    const raw = localStorage.getItem(marksKey(me));
    if (raw) return { all: 0, ids: [], ...(JSON.parse(raw) as Partial<ReadMarks>) };
    const first: ReadMarks = { all: Date.now() * 1000, ids: [] };
    saveMarks(me, first);
    return first;
  } catch {
    return { all: 0, ids: [] };
  }
}

function saveMarks(me: string, marks: ReadMarks): void {
  try {
    localStorage.setItem(marksKey(me), JSON.stringify(marks));
  } catch {
    // Private windows may refuse storage; cards just stay unread here.
  }
}

/** Project pages by seed, looked up once per page view. */
const pages = new Map<string, Promise<string | null>>();

/** The listing id of a card's project, for its link. */
export function projectPageOf(seed: string): Promise<string | null> {
  let found = pages.get(seed);
  if (!found) {
    found = listingIdOf(seed);
    pages.set(seed, found);
    found.then(
      (id) => id ?? pages.delete(seed),
      () => pages.delete(seed),
    );
  }
  return found;
}
