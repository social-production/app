import { t } from '#lib/i18n/index.ts';
import type { ProjectCard } from '#lib/domain/projects.ts';
import { scopeTag } from '#lib/domain/scopes.ts';
import { foundNetworkSoftware, networkSoftware } from '#lib/services/networkSoftware.ts';
import { PINS_MAX, pinnedCards, proposePins } from '#lib/services/scopePins.ts';
import { repositoryOf } from '#lib/services/software.ts';

import type { ScopeState } from './scopeState.svelte.ts';

/**
 * A channel's or community's pinned cards, leading its feed (ADR 0129), and #platform's Source
 * code line. Pins change by an edit from a card's ⋯ menu. On #platform, until a vote decides
 * its pins, the Network software is pinned (ADR 0126); a founder's app founds it if missing.
 */
export class ScopePins {
  ids = $state<string[]>([]);
  cards = $state<ProjectCard[]>([]);
  repository = $state('');
  /** What the last Pin or Unpin did, under the pinned cards. */
  notice = $state('');
  /** Read once: the feed waits for it, so pinned cards don't push the others down. */
  loaded = $state(false);

  constructor(private readonly s: ScopeState) {}

  async load(): Promise<void> {
    const s = this.s;
    let software: ProjectCard | null = null;
    if (s.platform) {
      software = await networkSoftware().catch(() => null);
      if (software) this.repository = (await repositoryOf(software.id)) ?? '';
      else void foundNetworkSoftware().catch(() => null);
    }
    const decided = s.project?.charter?.pins ?? null;
    const ids = decided ?? (software ? [software.id] : []);
    const tag = s.platform ? '#platform' : scopeTag(s.kind, s.slug);
    const found = await pinnedCards(tag, ids).catch(() => []);
    this.ids = ids;
    this.cards = ids.flatMap((id) => {
      const card = found.find((c) => c.id === id) ?? (software?.id === id ? software : null);
      return card ? [card] : [];
    });
    this.loaded = true;
  }

  pinned = (id: string): boolean => this.ids.includes(id);

  toggle = (id: string): void => {
    const scope = this.s.scope?.id;
    if (!scope) {
      this.notice = t('Join to pin items here.');
      return;
    }
    const next = this.pinned(id)
      ? this.ids.filter((x) => x !== id)
      : [...this.ids, id].slice(-PINS_MAX);
    this.notice = '';
    void proposePins(scope, next).then(
      async () => {
        await this.s.reload();
        await this.s.gov?.load();
        await this.load();
        this.notice = this.ids.join() === next.join() ? '' : t('Pin vote started.');
      },
      (e: unknown) => (this.notice = e instanceof Error ? e.message : String(e)),
    );
  };
}
