/**
 * Which network each listed project is on. A listing's id is the hash of what it says, so its
 * seed never changes: a project seen once, in the feed or opened, needs no question about it
 * again (ADR 0172). Kept on this device, the newest few hundred.
 */
const KEY = 'sp.listings';
const MOST = 400;

export interface ListedAt {
  seed: string;
  title: string;
}

let known: Map<string, ListedAt> | undefined;

function all(): Map<string, ListedAt> {
  if (known) return known;
  try {
    known = new Map(JSON.parse(localStorage.getItem(KEY) ?? '[]') as [string, ListedAt][]);
  } catch {
    known = new Map(); // Private mode, or not ours: start empty.
  }
  return known;
}

export const listedAt = (id: string): ListedAt | undefined => all().get(id);

export function rememberListings(found: [string, ListedAt][]): void {
  const map = all();
  const fresh = found.filter(([id, l]) => l.seed && map.get(id)?.title !== l.title);
  if (fresh.length === 0) return;
  for (const [id, l] of fresh) {
    map.delete(id);
    map.set(id, l);
  }
  for (const id of [...map.keys()].slice(0, Math.max(0, map.size - MOST))) map.delete(id);
  try {
    localStorage.setItem(KEY, JSON.stringify([...map]));
  } catch {
    // Full or refused: they are still known until the page closes.
  }
}
