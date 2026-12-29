/**
 * The calls services make. What a page reads is counted, so it can show once it is whole, and
 * kept for the next time it opens (pageReads.ts, ADR 0205). Housekeeping in this folder calls
 * `connection.ts` itself: no page waits for it.
 */
import type { CellId } from '@holochain/client';

import { callCell as onCell, callZome as onRole, isGuest, type Role } from './connection.ts';
import { forgetAnswers } from './keptAnswers.ts';
import { pageRead } from './pageReads.ts';
import { isBehind } from './priority.ts';
import { changesNothing } from './sharedReads.ts';
import { seedOf, spaceInSeed } from './spaces.ts';

/** What the directory tells anyone: it may stay on the device. */
const PUBLIC = new Set([
  'get_people',
  'get_profile',
  'get_standing',
  'get_listing',
  'find_listing',
  'scope_image',
  'get_cover',
  'get_board',
  'get_feedback',
  'list_feedback',
  'list_feedback_comments',
  'comments_of',
]);
/** In a public space, but only for the few it is shown to: never on the device. */
const FOR_A_FEW = new Set(['service_requests', 'requests', 'urgent_reports', 'event_invites']);
/** Written in the background, about nothing a page shows. */
const HOUSEKEEPING = new Set(['record_active', 'enable_notices', 'send_notice']);
/** Answered on the way into a chat, and never the same twice. */
const NOT_KEPT = new Set(['my_agent', 'joining', 'deleted_chats']);

async function write<T>(cell: string, fn: string, call: () => Promise<T>): Promise<T> {
  if (HOUSEKEEPING.has(fn)) return call();
  forgetAnswers(cell);
  try {
    return await call();
  } finally {
    // A read that overlapped the write may have been answered as things were before it.
    forgetAnswers(cell);
    if (fn.endsWith('_listing')) forgetAnswers('index');
  }
}

/** A call on one of the person's own three apps. */
export function callZome<T>(role: Role, zome: string, fn: string, payload?: unknown): Promise<T> {
  const call = () => onRole<T>(role, zome, fn, payload);
  if (NOT_KEPT.has(fn)) return call();
  const cell = isGuest() ? `guest ${role}` : role;
  if (!changesNothing(fn)) return write(cell, fn, call);
  const open = role === 'directory' && PUBLIC.has(fn);
  return pageRead({ cell, fn: `${zome}.${fn}`, payload, open }, call);
}

/** A call on a space in the commons, or on a private space's or a chat's own cell. */
export function callCell<T>(
  cellId: CellId,
  zome: string,
  fn: string,
  payload?: unknown,
): Promise<T> {
  const call = () => onCell<T>(cellId, zome, fn, payload);
  const seed = seedOf(cellId);
  const cell = seed ?? cellId.map((part) => part.join('.')).join('/');
  if (!changesNothing(fn)) return write(cell, fn, call);
  const open = !!seed && !!spaceInSeed(seed) && !FOR_A_FEW.has(fn);
  return pageRead({ cell, fn: `${zome}.${fn}`, payload, open, behind: isBehind(seed) }, call);
}
