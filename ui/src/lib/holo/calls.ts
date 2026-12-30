/**
 * The calls services make. What a page reads is counted, so it can show once it is whole, and
 * kept for the next time it opens (pageReads.ts, ADR 0205). Housekeeping in this folder calls
 * `connection.ts` itself: no page waits for it.
 */
import type { CellId } from '@holochain/client';

import { callCell as onCell, callZome as onRole, isGuest, type Role } from './connection.ts';
import { answerKey, forgetAnswers } from './keptAnswers.ts';
import { pageRead } from './pageReads.ts';
import { isBehind } from './priority.ts';
import { unlessQuiet } from './quiet.ts';
import { changesNothing } from './sharedReads.ts';
import { seedOf, spaceInSeed } from './spaces.ts';

/**
 * What may stay on the device: only these, so a new question doesn't until somebody says so here.
 * What a private community, a direct or a group chat holds is in a network of its own, never in the
 * directory or the commons, so the first test is where the answer comes from (`callCell`).
 *
 * The directory's: who somebody is and what is listed, which it tells anyone. Not `get_people`: the
 * people of a private chat are asked for together, so its question says who is in there.
 */
const PUBLIC = new Set([
  'get_profile',
  'get_standing',
  'get_listing',
  'scope_image',
  'get_cover',
  'get_board',
  'get_feedback',
  'list_feedback',
  'list_feedback_comments',
  'comments_of',
  // Yours alone, but every page needs it to leave out whom you blocked, also before the connection.
  'my_blocks',
]);
/** A commons space's, which its page shows to anyone, signed out too. Not here: requests and who won
 * them, urgent reports, invites, loans, payments, who gets what of a batch, and what is only yours
 * (`read_at`, `my_…`). */
const PUBLIC_IN_COMMONS = new Set([
  ...['get_project', 'base_charter', 'space_facts', 'signal_counts', 'link_lineage'],
  ...['applied', 'list_values', 'list_proposals', 'list_plans', 'plan_lead_changes', 'software'],
  ...['link_sides', 'list_links', 'asset_decisions', 'batch_decisions'],
  ...['list_activities', 'funds', 'inventory'],
  ...['list_messages', 'older_messages', 'message_votes', 'post_media', 'message_photos'],
  ...['post_version', 'moderation', 'message_moderation', 'get_chunk'],
]);
/** A question that names a private space, or a chat. */
const PRIVATE_SEED = /\.(private|organized)\.|\b(direct|group)\./;
/** Written in the background, about nothing a page shows. */
const HOUSEKEEPING = new Set(['record_active', 'enable_notices', 'send_notice']);
/** Answered on the way into a chat, and never the same twice. */
const NOT_KEPT = new Set(['my_agent', 'joining', 'deleted_chats']);

const saysNothingPrivate = (payload: unknown): boolean =>
  !PRIVATE_SEED.test(JSON.stringify(payload ?? null));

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

/** One of several questions `ask` sends together, about what the directory tells anyone: kept by
 * itself, so the device never holds whom it was asked with. */
export function keptApart<T>(what: string, one: string, ask: () => Promise<T>): Promise<T> {
  const cell = isGuest() ? 'guest-directory' : 'directory';
  return pageRead({ cell, fn: what, payload: one, open: true }, ask);
}

/** A call on one of the person's own three apps. */
export function callZome<T>(role: Role, zome: string, fn: string, payload?: unknown): Promise<T> {
  const call = () => onRole<T>(role, zome, fn, payload);
  if (NOT_KEPT.has(fn)) return call();
  const cell = isGuest() ? `guest-${role}` : role;
  if (!changesNothing(fn)) return write(cell, fn, call);
  const open = role === 'directory' && PUBLIC.has(fn) && saysNothingPrivate(payload);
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
  const open =
    !!seed && !!spaceInSeed(seed) && PUBLIC_IN_COMMONS.has(fn) && saysNothingPrivate(payload);
  const what = { cell, fn: `${zome}.${fn}`, payload, open, behind: isBehind(seed) };
  const read = () => pageRead(what, call);
  return what.behind
    ? unlessQuiet(cellId, seed, fn, answerKey(cell, what.fn, payload), read)
    : read();
}
