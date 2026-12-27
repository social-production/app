import type { NotificationItem } from './notifications.ts';
import type { TakedownKind } from './takedowns.ts';

import { t } from '#lib/i18n/index.ts';

/** A child abuse report waiting for this moderator (ADR 0184). It holds nothing of the item. */
export interface UrgentReport {
  report: string;
  /** When it was reported (µs). */
  at: number;
  /** The space's seed, and the comment or message in it (`null`: the space itself). */
  seed: string;
  message: string | null;
  kind: TakedownKind;
  author: string;
  authorName: string;
  /** What the reporter wrote. */
  said: string;
  /** How many people reported it, or agreed with the report. */
  people: number;
}

/** The report's card in Notifications: that one waits, not what about. */
export function urgentNotifications(open: UrgentReport[]): Omit<NotificationItem, 'isUnread'>[] {
  return open.map((u) => ({
    id: `urgent-report:${u.report}`,
    kind: 'urgent-report',
    subject: 'account',
    seed: '',
    projectMode: null,
    actor: '',
    title: t('Child abuse reported'),
    body: t('Something needs a moderator now.'),
    lead: null,
    target: { urgent: true },
    createdAt: u.at,
  }));
}
