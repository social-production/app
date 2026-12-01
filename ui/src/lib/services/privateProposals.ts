import { isPrivateSeed, type Charter } from '#lib/domain/projects.ts';
import { scopeTag, tagScope, type Scope } from '#lib/domain/scopes.ts';
import {
  callCell,
  callZome,
  newPrivateEventSeed,
  projectCell,
  type ActionHash,
} from '#lib/holo/index.ts';

import { listOnCommunity, sendEventInvite } from './events.ts';
import { myAgent } from './people.ts';
import { listingFor } from './projects.ts';
import { charterOut } from './scopeImages.ts';

/**
 * A proposal posted in a private community (ADR 0126): its own private network, as a
 * private-community event is (ADR 0069), tagged with the community and listed on it for its
 * members. You're invited too, for your other devices. Returns its seed (its address).
 */
export async function createPrivateProposal(charter: Charter, community: Scope): Promise<string> {
  const me = await myAgent();
  const seed = newPrivateEventSeed(me, false);
  const cell = await projectCell(seed, charter.title);
  const tags = [scopeTag('community', community.slug)];
  await callCell<ActionHash>(cell, 'project', 'create_charter', charterOut({ ...charter, tags }));
  await listOnCommunity(community.id, seed);
  await sendEventInvite(me, seed);
  return seed;
}

/** Whether `tags` put a space somewhere public: a channel, or a community that isn't one of
 * the viewer's private ones (`privateSlugs`). */
export function publicTags(tags: string[], privateSlugs: Set<string>): string[] {
  return tags.filter((tag) => {
    const scope = tagScope(tag);
    if (!scope) return false;
    return scope.kind === 'channel' || !privateSlugs.has(scope.slug);
  });
}

interface FoundListing {
  id: ActionHash;
  listing: { title: string; summary: string; tags: string[] };
}

/**
 * Keep a space's directory listing in step with its charter, from its creator's app: a private
 * space whose passed edit added a public channel or community gets its first listing, which is
 * what makes it public (ADR 0126; one way: listings are never deleted); a listed one gets its
 * new title and tags. Anyone else's app does nothing (only the creator may write it).
 */
export async function syncListing(
  seed: string,
  creator: string,
  charter: Charter,
  privateSlugs: Set<string>,
): Promise<'listed' | 'updated' | null> {
  if (creator !== (await myAgent())) return null;
  const want = listingFor(seed, charter);
  const found = await callZome<FoundListing | null>('directory', 'identity', 'find_listing', seed);
  if (!found) {
    if (!isPrivateSeed(seed) || publicTags(charter.tags, privateSlugs).length === 0) return null;
    await callZome<ActionHash>('directory', 'identity', 'create_listing', want);
    return 'listed';
  }
  const same =
    found.listing.title === want.title &&
    found.listing.summary === want.summary &&
    found.listing.tags.join('\n') === want.tags.join('\n');
  if (same) return null;
  await callZome<ActionHash>('directory', 'identity', 'update_listing', {
    id: found.id,
    listing: want,
  });
  return 'updated';
}
