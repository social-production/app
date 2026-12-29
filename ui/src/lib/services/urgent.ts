import { t } from '#lib/i18n/index.ts';
import type { ChatAttachment } from '#lib/domain/chat.ts';
import { NO_WORDS, VISIBLE, type Moderation } from '#lib/domain/moderation.ts';
import type { UrgentReport } from '#lib/domain/urgent.ts';
import {
  callCell,
  callZome,
  hashToString,
  stringToHash,
  type ActionHash,
  type AgentPubKey,
} from '#lib/holo/index.ts';

import { listMessages, queued } from './chat.ts';
import { messagePhotos, postPhotos } from './discussions.ts';
import {
  getMessageModeration,
  getModeration,
  toModeration,
  type ModerationWire,
} from './moderation.ts';
import { namesOf } from './people.ts';
import { cellFor, getProject, listingIdOf } from './projects.ts';
import { spaceVersion } from './spaceEdits.ts';

/**
 * Child abuse reports sealed to this moderator (ADR 0184): which still wait, what is needed to
 * decide, and removing the item. The item itself is read only when the moderator uncovers it.
 */
interface UrgentWire {
  at: number;
  urgent: {
    space: ActionHash;
    seed: string;
    item: ActionHash;
    kind: UrgentReport['kind'];
    report: ActionHash;
    author: AgentPubKey;
  };
}

const moderationOf = async (seed: string, message: string | null): Promise<Moderation> =>
  message
    ? ((await getMessageModeration({ seed }, [message]))[message] ?? VISIBLE)
    : getModeration({ seed });

/** The reports still waiting for this moderator, newest first: open, and not one they already
 * said isn't child abuse. Someone who isn't a moderator has none, for one read. */
export async function urgentReports(): Promise<UrgentReport[]> {
  const wire = await callZome<UrgentWire[]>('directory', 'identity', 'urgent_reports', null);
  if (wire.length === 0) return [];
  const read = await Promise.allSettled(
    wire.map(async ({ at, urgent: u }): Promise<UrgentReport | null> => {
      const message = hashToString(u.item) === hashToString(u.space) ? null : hashToString(u.item);
      const { report } = await moderationOf(u.seed, message);
      if (!report || report.id !== hashToString(u.report)) return null;
      const open = report.resolution !== 'removed' && report.resolution !== 'dismissed';
      if (!open || report.activeVote === 'no') return null;
      return {
        report: report.id,
        at,
        seed: u.seed,
        message,
        kind: u.kind,
        author: hashToString(u.author),
        authorName: '',
        said: report.description === NO_WORDS ? '' : report.description,
        people: report.yesCount,
      };
    }),
  );
  const open = read.flatMap((r) => (r.status === 'fulfilled' && r.value ? [r.value] : []));
  // Never "Nothing urgent" because a read failed.
  const failed = read.find((r) => r.status === 'rejected');
  if (open.length === 0 && failed) throw failed.reason;
  const names = await namesOf([...new Set(open.map((u) => u.author))]).catch(
    (): Record<string, string> => ({}),
  );
  return open.map((u) => ({ ...u, authorName: names[u.author] ?? t('Someone') }));
}

/** What a moderator uncovers: the item's words, and its photos with the space they are read from. */
export interface Uncovered {
  text: string;
  photos: ChatAttachment[];
  space: string;
}

export async function uncover(u: UrgentReport): Promise<Uncovered> {
  const space = (await listingIdOf(u.seed)) ?? u.seed;
  if (u.message) {
    const [messages, photos] = await Promise.all([
      listMessages({ seed: u.seed }),
      messagePhotos(space, u.message),
    ]);
    return { text: messages.find((m) => m.id === u.message)?.body ?? '', photos, space };
  }
  const [project, version, photos] = await Promise.all([
    getProject(space),
    spaceVersion(space).catch(() => null),
    postPhotos(space),
  ]);
  const words = [
    version?.title ?? project.charter?.title,
    version?.text ?? project.charter?.description,
  ];
  // A post's title is its first words, so it would be said twice.
  const text = u.kind === 'post' ? words.slice(1) : words;
  return { text: text.filter(Boolean).join('\n\n'), photos, space };
}

/** Remove what was reported, alone. */
export async function removeReported(u: UrgentReport): Promise<Moderation> {
  const cell = await cellFor({ seed: u.seed });
  const wire = await queued(() =>
    callCell<ModerationWire>(cell, 'discussion', 'remove_item', stringToHash(u.report)),
  );
  return toModeration(wire);
}
