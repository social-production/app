import { displayName, unread, type Person } from '#lib/domain/people.ts';

import { getPerson } from './people.ts';

/** When to ask again for a name that couldn't be read. */
const WAITS_MS = [2_000, 5_000, 10_000, 20_000];

/**
 * Names for `agents`, each given to `show` as it comes, so one that is slow or can't be read
 * holds nobody else's up (ADR 0193). Until then a page has none and shows its placeholder.
 * Settles once each was shown or failed for the first time; a failed one is still asked again.
 */
export async function namesAsTheyCome(
  agents: string[],
  show: (agent: string, name: string) => void,
): Promise<void> {
  const read = (agent: string) => getPerson(agent).then((p) => show(agent, displayName(p)));
  const again = async (agent: string): Promise<void> => {
    for (const wait of WAITS_MS) {
      await new Promise((done) => setTimeout(done, wait));
      const shown = await read(agent).then(
        () => true,
        () => false,
      );
      if (shown) return;
    }
  };
  await Promise.all([...new Set(agents)].map((a) => read(a).catch(() => void again(a))));
}

/** Everyone in a list, as they were in `before`, or not read yet. */
export function soFar(agents: string[], before: Person[]): Person[] {
  const known = new Map(before.map((p) => [p.agent, p]));
  return agents.map((agent) => known.get(agent) ?? unread(agent));
}

/** Everyone in a list, read now; someone who can't be is as they were in `before`. */
export function whoTheyAre(agents: string[], before: Person[]): Promise<Person[]> {
  return Promise.all(
    soFar(agents, before).map((known) => getPerson(known.agent).catch(() => known)),
  );
}
