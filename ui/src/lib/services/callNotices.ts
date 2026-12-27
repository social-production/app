import { callLink, chatOfLink, type CallNoticeKind } from '#lib/domain/callNotices.ts';
import { t } from '#lib/i18n/index.ts';
import { callZome, sendNotice, stringToHash, type Notice } from '#lib/holo/index.ts';

import { isBlocked } from './blocks.ts';
import { directPeer, nameOf } from './calls.ts';
import { viewer } from './people.ts';

/**
 * A call's notices to the other person's closed apps (ADR 0181). The titles are for apps from
 * before it, which show a notice as it is; newer ones word it themselves in the reader's language.
 */
const TITLES: Record<CallNoticeKind, (me: string) => string> = {
  call: (me) => `${me} is calling you`,
  'missed-call': (me) => `Missed call from ${me}`,
  'call-over': (me) => `${me}’s call was answered`,
};

async function tell(chat: string, callId: string, kind: CallNoticeKind): Promise<void> {
  const [peer, me] = await Promise.all([
    directPeer(chat),
    viewer().then(
      (v) => v.name,
      () => '',
    ),
  ]);
  if (!peer) return;
  await sendNotice([peer], {
    kind,
    category: 'calls',
    title: TITLES[kind](me || 'Someone'),
    body: '',
    link: callLink(chat, callId),
  });
}

/** Whether one of this person's closed apps can be woken: their route lists a relay and a device. */
async function canWake(chat: string): Promise<boolean> {
  const peer = await directPeer(chat);
  if (!peer) return false;
  const route = await callZome<{ relays: unknown[]; devices: unknown[] } | null>(
    'directory',
    'relays',
    'route_of',
    stringToHash(peer),
  );
  return !!route && route.relays.length > 0 && route.devices.length > 0;
}

export interface CallNotices {
  canWake: Promise<boolean>;
  /** Answered or declined on one device: their other devices stop ringing. */
  over(): void;
  /** The caller gave up. */
  missed(): void;
}

/** Ring the other person's closed apps for this call. Best effort, like every notice. */
export function ringClosedApps(chat: string, callId: string): CallNotices {
  const rang = tell(chat, callId, 'call').catch(() => undefined);
  const wakes = canWake(chat);
  wakes.catch(() => undefined);
  // In order: a phone that heard the end first would ring for nothing.
  const then = (kind: CallNoticeKind): void =>
    void rang.then(() => tell(chat, callId, kind)).catch(() => undefined);
  return {
    canWake: wakes,
    over: () =>
      void wakes.then(
        (can) => can && then('call-over'),
        () => undefined,
      ),
    missed: () => then('missed-call'),
  };
}

/**
 * A missed call that reached this open app, worded here: anyone can send a notice, so its own
 * words aren't trusted. Null if it isn't from one of your direct chats.
 */
export async function missedCall(notice: Notice): Promise<Notice | null> {
  if (notice.kind !== 'missed-call') return null;
  const chat = chatOfLink(notice.link);
  const peer = chat ? await directPeer(chat) : null;
  if (!chat || !peer || (await isBlocked(peer))) return null;
  return {
    ...notice,
    title: await nameOf(peer),
    body: t('Missed call'),
    link: `/messages?conversation=${encodeURIComponent(chat)}`,
  };
}
