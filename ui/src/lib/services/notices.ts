import { categoryOf } from '#lib/domain/notificationCategories.ts';
import type { NotificationKind } from '#lib/domain/notifications.ts';
import { onNotice as onAnyNotice, sendNotice } from '#lib/holo/index.ts';
import { lookAgain } from '#lib/holo/quiet.ts';

export { enableNotices } from '#lib/holo/index.ts';

import { viewer } from './people.ts';

/** Told as notices arrive. Each is news from some space, so the next look asks which (ADR 0210). */
export const onNotice: typeof onAnyNotice = (told) =>
  onAnyNotice((notice, from) => {
    lookAgain();
    told(notice, from);
  });

/** The longest body a notice carries (the zome refuses more than 500 characters). */
const BODY_MAX = 280;

export function clip(text: string, max = BODY_MAX): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  return flat.length > max ? `${flat.slice(0, max - 1).toWellFormed()}…` : flat;
}

/**
 * Tell `to` about a card this write just made for them (ADR 0108), worded as the card is.
 * Never throws: the card is on the chain either way, and the notice is only a nudge.
 */
export async function notify(
  to: (string | null | undefined)[],
  kind: NotificationKind,
  title: (me: string) => string,
  body: string,
  link: string,
): Promise<void> {
  try {
    const me = await viewer();
    const people = [...new Set(to.filter((a): a is string => !!a && a !== me.agent))];
    if (!people.length) return;
    await sendNotice(people, {
      kind,
      category: categoryOf[kind],
      title: title(me.name || 'Someone'),
      body: clip(body),
      link,
    });
  } catch {
    /* Best effort. */
  }
}

/** Tell the people a message @mentions (`found`), as their mention cards say (ADR 0047). */
export function notifyMentions(
  found: Promise<string[]>,
  where: string,
  body: string,
  link: string,
): void {
  void found.then(
    (to) => notify(to, 'mention', (me) => `${me} mentioned you ${where}`, body, link),
    () => undefined,
  );
}
