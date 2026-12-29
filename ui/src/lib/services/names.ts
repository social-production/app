import { displayName, unread, type Person } from '#lib/domain/people.ts';
import { t } from '#lib/i18n/index.ts';

import { knownName } from './nameBook.ts';
import { getPerson } from './people.ts';

/** When to ask again for a name that couldn't be read. */
const WAITS_MS = [2_000, 5_000, 10_000, 20_000];

/**
 * Names for `agents`, each given to `show` as it comes, so one that is slow or can't be read
 * holds nobody else's up (ADR 0193). A name this device knows is given at once, and again when it
 * was read; without one a page shows its placeholder. "Someone" is only for a person who still
 * can't be read after the last try. Settles once each was read or failed for the first time.
 */
export async function namesAsTheyCome(
  agents: string[],
  show: (agent: string, name: string) => void,
): Promise<void> {
  const everyone = [...new Set(agents)];
  for (const agent of everyone) {
    const known = knownName(agent);
    if (known) show(agent, known);
  }
  const read = (agent: string) =>
    getPerson(agent).then((p) => {
      const known = p.profile ? undefined : knownName(agent);
      show(agent, known ?? displayName(p));
    });
  const again = async (agent: string): Promise<void> => {
    for (const wait of WAITS_MS) {
      await new Promise((done) => setTimeout(done, wait));
      const shown = await read(agent).then(
        () => true,
        () => false,
      );
      if (shown) return;
    }
    if (!knownName(agent)) show(agent, t('Someone'));
  };
  await Promise.all(everyone.map((a) => read(a).catch(() => void again(a))));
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
