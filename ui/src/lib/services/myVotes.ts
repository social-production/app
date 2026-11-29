import type { ProjectCard, Stance } from '#lib/domain/projects.ts';
import { callCell, commonsCell, hashToString, type ActionHash } from '#lib/holo/index.ts';

/** The viewer's own Support or Oppose on each commons space, by space id, from their chain
 * (`project/my_signals`). Feed cards come from an index that knows only the counts. Empty for
 * guests, and on a node whose coordinators predate the call. */
async function myStances(): Promise<Map<string, Stance>> {
  try {
    const rows = await callCell<{ space: ActionHash; stance: Stance }[]>(
      await commonsCell(),
      'project',
      'my_signals',
      null,
    );
    return new Map(rows.map((r) => [hashToString(r.space), r.stance]));
  } catch {
    return new Map();
  }
}

/** `cards` with `mine` set from the viewer's own signals (a card's seed is
 * `<creator>.space.<space id>`). */
export async function withMine<T extends ProjectCard>(cards: T[]): Promise<T[]> {
  if (cards.length === 0) return cards;
  const mine = await myStances();
  if (mine.size === 0) return cards;
  return cards.map((card) => {
    const space = card.networkSeed.split('.space.')[1];
    return { ...card, mine: (space && mine.get(space)) || null };
  });
}
