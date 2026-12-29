import { CellType, setSigningCredentials, type ActionHash, type CellId } from '@holochain/client';

import { freshNonce } from '#lib/domain/oneChat.ts';

import { callZome, connect, connection, isConnecting, isGuest, personHere } from './connection.ts';
import { grantCell } from './browserSession.ts';
import { guestCell } from './guest.ts';
import { rememberCommons, rememberedCommons } from './earlySocket.ts';
import { pageWaits } from './pageReads.ts';
import { spaceInSeed, tagSeed, tagSpace } from './spaces.ts';

/** Cell ids resolved (or being resolved) this page view, by network seed. Two reads of a
 * project not opened before arrive together (the Links tab reads its page and its links);
 * sharing one lookup keeps them from cloning it twice. */
const known = new Map<string, Promise<CellId>>();

/** Each chat's admission from its invitation, by seed: the proof a joiner clones it with. */
const admissions = new Map<string, Uint8Array>();
export const admitWith = (seed: string, proof: Uint8Array): void =>
  void admissions.set(seed, proof);

/**
 * The person's cell for one project. Public projects, events and help requests all live in
 * one shared network, the commons (ADR 0065): the project role's base cell, which every
 * person already has, so opening one starts nothing. Their seed `<creator>.space.<charter
 * hash>` names the space, and calls through the returned cell id name it (`spaceOf`). A
 * private event is still its own network (a clone seeded `<creator>.private.<nonce>`).
 */
export function projectCell(networkSeed: string, title: string): Promise<CellId> {
  return pageWaits(cellFor(networkSeed, title));
}

async function cellFor(networkSeed: string, title: string): Promise<CellId> {
  // A page this device kept shows before the connection is made: its cell is known too.
  const early = isConnecting() ? rememberedCommons() : null;
  const kept = early && spaceInSeed(networkSeed);
  if (kept) return spaceIn(early, networkSeed, kept);
  // A guest reads the project through the gateway's archivist instead (guest.ts).
  if (!(await connect()) && isGuest()) return guestCell(networkSeed);
  const space = spaceInSeed(networkSeed);
  if (space) return spaceCell(networkSeed, space);
  return cloneOf('project', networkSeed, title);
}

/** The commons cell itself (the project role's base cell): where public spaces are founded. */
export async function commonsCell(): Promise<CellId> {
  const { ws } = await connection();
  let cell = commons.get(ws);
  if (!cell) {
    cell = findCommons();
    commons.set(ws, cell);
    cell.catch(() => commons.delete(ws));
  }
  return cell;
}

/** It stays the same for as long as the socket is open, and every project you open asks: looking
 * it up each time cost a round trip before the first read (ADR 0173). */
const commons = new WeakMap<object, Promise<CellId>>();

async function findCommons(): Promise<CellId> {
  const { ws, session } = await connection();
  const info = ws.cachedAppInfo ?? (await ws.appInfo());
  const base = info?.cell_info.project?.find((c) => c.type === CellType.Provisioned);
  if (base?.type !== CellType.Provisioned) throw new Error('This account has no project cell.');
  const cellId = base.value.cell_id;
  if (session) setSigningCredentials(cellId, session);
  rememberCommons([cellId[0], cellId[1]]);
  return cellId;
}

function spaceIn(commons: CellId, networkSeed: string, space: ActionHash): CellId {
  const cell: CellId = [commons[0], commons[1]];
  tagSpace(cell, space);
  tagSeed(cell, networkSeed);
  return cell;
}

function spaceCell(networkSeed: string, space: ActionHash): Promise<CellId> {
  const cached = known.get(networkSeed);
  if (cached) return cached;
  const resolving = commonsCell().then((base) => spaceIn(base, networkSeed, space));
  known.set(networkSeed, resolving);
  resolving.catch(() => known.delete(networkSeed));
  return resolving;
}

/**
 * The person's cell for one direct or group chat (a clone of the conversation DNA, seeded
 * `<creator key>.<direct|group>.<nonce>`, ADR 0043). Only the seed's holders can find it.
 */
export function conversationCell(networkSeed: string): Promise<CellId> {
  return pageWaits(cloneOf('conversation', networkSeed, 'chat'));
}

/** The network seeds of every clone of `role` on this node: the private events this person
 * has opened here, or their chats. */
export async function clonedSeeds(role: CloneRole): Promise<string[]> {
  const { ws } = await connection();
  const cells = (await ws.appInfo())?.cell_info[role] ?? [];
  return cells.flatMap((c) =>
    c.type === CellType.Cloned ? [c.value.dna_modifiers.network_seed] : [],
  );
}

function cloneOf(role: CloneRole, networkSeed: string, name: string): Promise<CellId> {
  const cached = known.get(networkSeed);
  if (cached) return cached;
  const resolving = resolveCell(role, networkSeed, name);
  known.set(networkSeed, resolving);
  resolving.catch(() => known.delete(networkSeed));
  return resolving;
}

type CloneRole = 'project' | 'conversation';

/** Shown when a chat is opened before its invitation: joining without one is refused, and a
 * refused join leaves its clone behind, which would block the real join later. */
export const NEEDS_INVITATION = 'This chat needs an invitation. Ask someone in it to invite you.';

/** Shown when a chat you deleted is asked for: joining it again would give this device's key two
 * histories in it (ADR 0197). */
export const DELETED_CHAT = 'You deleted this chat.';

/** Each private chat this device has a copy of. */
export interface ChatClone {
  seed: string;
  dna: Uint8Array;
  running: boolean;
}

export async function chatClones(): Promise<ChatClone[]> {
  const { ws } = await connection();
  const cells = (await ws.appInfo())?.cell_info.conversation ?? [];
  return cells.flatMap((c) =>
    c.type === CellType.Cloned
      ? [
          {
            seed: c.value.dna_modifiers.network_seed,
            dna: c.value.cell_id[0],
            running: c.value.enabled,
          },
        ]
      : [],
  );
}

/** Its copy is gone: don't answer with the old cell. */
export function forgetChat(seed: string): void {
  known.delete(seed);
  admissions.delete(seed);
}

async function refuseDeleted(seed: string): Promise<void> {
  const gone = await callZome<{ seed: string }[]>(
    'conversation',
    'messages',
    'deleted_chats',
  ).catch((e: unknown) => {
    // A server from before this can't delete chats, so there are none.
    if (/doesn't exist/.test(String(e))) return [];
    throw e;
  });
  if (gone.some((c) => c.seed === seed)) throw new Error(DELETED_CHAT);
}

/** The admission for `seed` from your inbox (it may not be loaded yet, e.g. after a reload). */
async function invitationProof(seed: string): Promise<Uint8Array | undefined> {
  const inbox = await callZome<{ seed: string; proof: Uint8Array | null }[]>(
    'conversation',
    'messages',
    'inbox',
  );
  for (const i of inbox) if (i.proof) admitWith(i.seed, i.proof);
  return admissions.get(seed);
}

async function resolveCell(role: CloneRole, networkSeed: string, title: string): Promise<CellId> {
  const { ws, session } = await connection();
  const info = await ws.appInfo();
  const existing = info?.cell_info[role]?.find(
    (c) => c.type === CellType.Cloned && c.value.dna_modifiers.network_seed === networkSeed,
  );
  if (!existing && role === 'conversation') await refuseDeleted(networkSeed);
  let proof = admissions.get(networkSeed);
  if (!existing && !proof) {
    // Your own: this device's pass. Someone else's: their invitation, with the pass in it.
    const mine = networkSeed.startsWith(`${personHere()}.`);
    proof = (mine ? undefined : await invitationProof(networkSeed)) ?? undefined;
    if (!proof && !mine && role === 'conversation') throw new Error(NEEDS_INVITATION);
    proof ??=
      (await callZome<Uint8Array | null>('conversation', 'messages', 'joining', networkSeed)) ??
      undefined;
  }
  let cellId: CellId;
  if (existing?.type === CellType.Cloned) {
    cellId = existing.value.cell_id;
  } else {
    const created = await retryWhenBusy(() =>
      ws.createCloneCell({
        role_name: role,
        modifiers: { network_seed: networkSeed },
        ...(proof ? { membrane_proof: proof } : {}),
        name: title.slice(0, 100),
      }),
    );
    cellId = created.cell_id;
    if (session) await grantCell(session, cellId);
  }
  if (session) setSigningCredentials(cellId, session);
  tagSeed(cellId, networkSeed);
  return cellId;
}

/**
 * Creating a cell writes the conductor's own state database. When another write lands at the
 * same moment (the seed node's archivist joining a new project), SQLite refuses with "database
 * is locked" (517) and Holochain doesn't retry, so we do, briefly.
 */
async function retryWhenBusy<T>(write: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await write();
    } catch (e) {
      if (attempt >= 5 || !String(e).includes('database is locked')) throw e;
      await new Promise((r) => setTimeout(r, 400 * attempt));
    }
  }
}

function nonce(bytes: number): string {
  const random = crypto.getRandomValues(new Uint8Array(bytes));
  return btoa(String.fromCharCode(...random)).replace(/[+/=]/g, '');
}

/** A fresh private event's seed (sp_event::Audience, ADR 0061): its address is secret, so
 * the random part is as long as a chat's. */
export function newPrivateEventSeed(creator: string, organized: boolean): string {
  return `${creator}.${organized ? 'organized' : 'private'}.${nonce(24)}`;
}

/** A fresh chat seed (sp_core::conversation::chat_seed): whoever knows it can find the chat,
 * so the random part is long. */
export function newChatSeed(creator: string, kind: 'direct' | 'group'): string {
  return `${creator}.${kind}.${nonce(24)}`;
}

/** The seed of the chat that takes a deleted one's place (`domain/oneChat.ts`). */
export function freshChatSeed(creator: string): string {
  return `${creator}.direct.${freshNonce(nonce(24))}`;
}
