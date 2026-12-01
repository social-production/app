import type { ProjectCard } from '#lib/domain/projects.ts';
import {
  NETWORK_SOFTWARE_DESCRIPTION,
  NETWORK_SOFTWARE_TITLE,
  isNetworkSoftware,
} from '#lib/domain/software.ts';

import { founders, myAgent } from './people.ts';
import { submitPlan } from './plans.ts';
import { createProject, feed } from './projects.ts';
import { loadSoftware } from './software.ts';
import { addValue } from './values.ts';

/**
 * The Network software service (ADR 0126): a fixed collective software service tagged
 * #platform, made with the network. Readers take the earliest; if there is none yet, a
 * founder's app founds it (only founders, so the index's lag can't fill #platform with copies).
 */
export async function networkSoftware(): Promise<ProjectCard | null> {
  const page = await feed({
    sort: 'oldest',
    window: 'all',
    q: NETWORK_SOFTWARE_TITLE,
    offset: 0,
    tag: '#platform',
    limit: 50,
  });
  const matches = page.items.filter((c) => isNetworkSoftware(c.mode, c.title, c.tags));
  return matches.sort((a, b) => a.createdAt - b.createdAt)[0] ?? null;
}

const founding = new Map<string, Promise<string | null>>();

/** Found the Network software when a founder opens #platform and finds none (once per run). */
export function foundNetworkSoftware(): Promise<string | null> {
  const key = 'network-software';
  let started = founding.get(key);
  if (!started) {
    started = (async () => {
      const [me, all] = await Promise.all([myAgent(), founders()]);
      if (!all.some((f) => f.agent === me)) return null;
      const id = await createProject({
        title: NETWORK_SOFTWARE_TITLE,
        description: NETWORK_SOFTWARE_DESCRIPTION,
        mode: 'collective-service',
        subtype: 'software',
        location_label: '',
        phase: 'Proposal',
        tags: ['#platform'],
        picture: null,
        cover: null,
      });
      await prebuild(id);
      return id;
    })();
    founding.set(key, started);
  }
  return started;
}

/** What the Network software is for, as values (ADR 0130). */
const VALUES = ['Open source', 'Reviewed changes', 'Updates everyone can trust'];

/**
 * Its founding (ADR 0130): values first (they're asked in the Proposal phase), then the
 * operations plan at the network's repository, which passes at once and puts it in Activity.
 */
async function prebuild(id: string): Promise<void> {
  for (const value of VALUES) await addValue(id, value).catch(() => undefined);
  const repository = (await loadSoftware(id).catch(() => null))?.repositoryUrl || null;
  await submitPlan(id, {
    kind: 'Organisation',
    title: 'Maintain the network software',
    description:
      'Anyone proposes changes as pull requests; the network votes on them, platform moderators merge the approved ones and publish updates.',
    demand_note: 'Every device on the network takes its updates from here.',
    subtype: 'software',
    repository_url: repository,
    location: null,
    recipients: null,
    stages: [
      {
        title: 'Review and merge',
        details: 'Pull requests are reviewed and voted on; moderators merge what passes.',
        start_date: null,
        end_date: null,
      },
    ],
  });
}
