import type { AssetItem } from '#lib/domain/assets.ts';
import { isPrivateSeed, type Project } from '#lib/domain/projects.ts';
import { callCell, stringToHash, type ActionHash } from '#lib/holo/index.ts';

import { requestMotion, type RequestInput } from './assetRequests.ts';
import { cellFor, getProject, listingIdOf, myProjectSeeds } from './projects.ts';

/** A project or event you can borrow for. */
export interface Borrower {
  id: string;
  seed: string;
  title: string;
  /** An organizer-run event: you approve this half yourself. */
  organizers: boolean;
  /** A private event: the lenders see only "A private event" and your name. */
  hidden: boolean;
}

/** What opens the borrowing form (`sp:borrow`, heard by BorrowHost): an item, or a project that
 * looks for one. `onFund`: the project goes on to raise money for the delivery. */
export type BorrowAsk =
  | { thing: AssetItem; manager: string }
  | { space: Borrower; onFund: (what: string, keeper: string) => void };

/** Open the borrowing form over this page. */
export const openBorrow = (ask: BorrowAsk): void =>
  void window.dispatchEvent(new CustomEvent('sp:borrow', { detail: ask }));

const BORROWS = ['proposal', 'productive', 'collective-service', 'personal-service', 'event'];

const canBorrow = (p: Project): boolean =>
  p.amMember &&
  !!p.charter &&
  BORROWS.includes(p.charter.mode) &&
  p.charter.subtype !== 'asset-management' &&
  (p.governance !== 'organizer_controlled' || p.amOrganizer);

/** The projects and events you're in that can borrow, by name. */
export async function myBorrowers(): Promise<Borrower[]> {
  const found = await Promise.allSettled(
    (await myProjectSeeds()).map(async (seed) => {
      const id = await listingIdOf(seed);
      return id ? getProject(id) : null;
    }),
  );
  return found
    .flatMap((f) => (f.status === 'fulfilled' && f.value && canBorrow(f.value) ? [f.value] : []))
    .map((p) => ({
      id: p.id,
      seed: p.networkSeed,
      title: p.charter?.title ?? '',
      organizers: p.governance === 'organizer_controlled',
      hidden: isPrivateSeed(p.id),
    }))
    .sort((a, b) => a.title.localeCompare(b.title));
}

/** Ask for yourself: one request, in the group that keeps it, whose members alone vote
 * (ADR 0136, 0138 §7). */
export async function borrowForMe(
  r: Omit<RequestInput, 'space' | 'spaceSeed' | 'spaceName'>,
): Promise<void> {
  await callCell<ActionHash>(
    await cellFor(r.manager),
    'governance',
    'propose',
    requestMotion(r, null, null),
  );
}

/** You have it: a personal borrower signs their own side, with no membership and no vote. */
export async function signReceivedForMe(
  manager: string,
  request: string,
  note: string,
  photos: string[] = [],
): Promise<void> {
  await callCell<ActionHash>(await cellFor(manager), 'assets', 'sign_hand_over', {
    request: stringToHash(request),
    side: 'Received',
    membership: null,
    note: note.trim(),
    photos: photos.map(stringToHash),
  });
}
