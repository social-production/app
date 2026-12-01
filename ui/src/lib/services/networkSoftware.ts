import type { ProjectCard } from '#lib/domain/projects.ts';
import {
  NETWORK_SOFTWARE_DESCRIPTION,
  NETWORK_SOFTWARE_TITLE,
  isNetworkSoftware,
} from '#lib/domain/software.ts';

import { founders, myAgent } from './people.ts';
import { createProject, feed } from './projects.ts';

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
      return createProject({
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
    })();
    founding.set(key, started);
  }
  return started;
}
