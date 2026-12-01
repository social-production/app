import type { ProjectCard } from '#lib/domain/projects.ts';

import { propose } from './governance.ts';
import { feed } from './projects.ts';

/** How many items a channel or community pins (sp_scope::PINS_MAX, ADR 0129). */
export const PINS_MAX = 3;

/** The cards a scope pins, in its order, from the items tagged with it. */
export async function pinnedCards(tag: string, ids: string[]): Promise<ProjectCard[]> {
  if (ids.length === 0) return [];
  const page = await feed({ sort: 'oldest', window: 'all', q: '', offset: 0, tag, limit: 50 });
  return ids.flatMap((id) => page.items.filter((c) => c.id === id));
}

/** Propose a scope's pins (ADR 0129): voted as its other edits, or at once where organisers
 * decide. */
export function proposePins(scope: string, pins: string[]): Promise<void> {
  return propose(scope, {
    Edit: { title: null, description: null, location: null, pins },
  });
}
