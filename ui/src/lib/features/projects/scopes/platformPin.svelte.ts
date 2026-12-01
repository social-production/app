import type { ProjectCard } from '#lib/domain/projects.ts';
import { foundNetworkSoftware, networkSoftware } from '#lib/services/networkSoftware.ts';
import { repositoryOf } from '#lib/services/software.ts';

/**
 * #platform's pinned Network software service and the repository it maintains (ADR 0126):
 * the card leads #platform's feed, the repository is the Source code line under its
 * description. A founder's app founds the service when #platform has none.
 */
export class PlatformPin {
  card = $state<ProjectCard | null>(null);
  repository = $state('');

  async load(): Promise<void> {
    const found = await networkSoftware().catch(() => null);
    if (!found) {
      // The index lists it within a minute or so.
      void foundNetworkSoftware().catch(() => null);
      return;
    }
    this.card = found;
    this.repository = (await repositoryOf(found.id)) ?? '';
  }
}
