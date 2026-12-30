import { decodeHashFromBase64, encodeHashToBase64 } from '@holochain/client';

import { callZome, connection } from './connection.ts';
import { onNoticeSignal } from './incoming.ts';
import { lookAgain } from './quiet.ts';

/**
 * Notices (ADR 0108): a write that makes a card for someone also tells them at once, through
 * the directory's `notices` zome (a remote signal, never stored). The list itself is still
 * built from the chains, so a lost notice costs nothing.
 */
export interface Notice {
  kind: string;
  category: string;
  title: string;
  body: string;
  /** An in-app path; opening the notification goes there. */
  link: string;
}

const ENABLED = 'sp.notices.enabled.';

/** Let other people's apps reach this one. Once per account per device (a repeat is a no-op
 * on the chain anyway). */
export async function enableNotices(): Promise<void> {
  const { ws } = await connection();
  const key = ENABLED + encodeHashToBase64(ws.myPubKey);
  if (stored(key)) return;
  await callZome<boolean>('directory', 'notices', 'enable_notices', null);
  try {
    localStorage.setItem(key, '1');
  } catch {
    /* Private windows may refuse storage; the call is simply repeated next time. */
  }
}

function stored(key: string): boolean {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

/** Tell `to` (agent keys) about something new. Best effort: a failure changes nothing. */
export async function sendNotice(to: string[], notice: Notice): Promise<void> {
  if (!to.length) return;
  await callZome<number>('directory', 'notices', 'send_notice', {
    to: to.map((agent) => decodeHashFromBase64(agent)),
    notice,
  });
}

function isNotice(value: unknown): value is Notice {
  if (!value || typeof value !== 'object') return false;
  const n = value as Record<string, unknown>;
  return ['kind', 'category', 'title', 'body', 'link'].every((k) => typeof n[k] === 'string');
}

/** Notices as they arrive while the app is open, and the device each came from (Holochain vouches
 * for it; empty from a node older than ADR 0199). */
export function onNotice(listener: (notice: Notice, from: string) => void): () => void {
  return onNoticeSignal((payload) => {
    lookAgain(); // news from some space
    const heard = payload as { notice?: unknown; from?: unknown } | null;
    const from = heard?.from instanceof Uint8Array ? encodeHashToBase64(heard.from) : '';
    if (isNotice(heard?.notice)) listener(heard.notice, from);
  });
}
