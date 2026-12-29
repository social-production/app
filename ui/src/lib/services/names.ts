import { displayName, unread, type Person } from '#lib/domain/people.ts';
import { t } from '#lib/i18n/index.ts';

import { pageStillOpening, pageWaits } from '#lib/holo/index.ts';

import { knownName } from './nameBook.ts';
import { getPerson } from './people.ts';

/** When to ask again for a name that couldn't be read. */
const WAITS_MS = [1_000, 2_000, 4_000, 8_000];

/**
 * Names for `agents`, given to `show`. A page being opened waits for them (ADR 0205), so all it
 * shows has its name; "Someone" is only for a person who can't be read by then, and stays. On a
 * page that is open already, a name that comes late still replaces it.
 */
export async function namesFor(
  agents: string[],
  show: (agent: string, name: string) => void,
): Promise<void> {
  const opening = pageStillOpening();
  let given = false;
  const everyone = [...new Set(agents)];
  for (const agent of everyone) {
    const known = knownName(agent);
    if (known) show(agent, known);
  }
  const named = new Set<string>();
  const read = async (agent: string): Promise<void> => {
    const person = await getPerson(agent);
    if (given) return;
    named.add(agent);
    const known = person.profile ? undefined : knownName(agent);
    show(agent, known ?? displayName(person));
  };
  const again = async (agent: string): Promise<void> => {
    for (const wait of WAITS_MS) {
      await new Promise((done) => setTimeout(done, wait));
      if (given || (await read(agent).then(isTrue, () => false))) return;
    }
  };
  const nobody = (): void => {
    for (const agent of everyone)
      if (!named.has(agent) && !knownName(agent)) show(agent, t('Someone'));
  };
  if (opening) {
    const all = everyone.map((a) => read(a).catch(() => again(a)));
    await pageWaits(Promise.all(all)).catch(() => undefined);
    given = true;
    return nobody();
  }
  await Promise.all(everyone.map((a) => read(a).catch(() => void again(a))));
  nobody();
}

const isTrue = (): boolean => true;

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
