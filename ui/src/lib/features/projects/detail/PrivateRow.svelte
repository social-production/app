<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';
  import type { Project } from '#lib/domain/projects.ts';
  import { tagScope } from '#lib/domain/scopes.ts';
  import { myClosedCommunities } from '#lib/services/closedCommunities.ts';
  import { publicTags, syncListing } from '#lib/services/privateProposals.ts';

  import { pageGate } from '#lib/stores/pageGate.svelte.ts';

  import '#lib/components/styles/ux/privatepost.css';

  /**
   * A private-community proposal's "Private to …" row (ADR 0126), and, for any space, its
   * creator's app keeping the directory listing in step: the first listing when a passed edit
   * made a private space public, new titles and tags after that.
   */
  let { project }: { project: Project } = $props();

  let privateSlugs = $state<Set<string> | null>(null);
  const read = (): void =>
    void myClosedCommunities()
      .then((all) => (privateSlugs = new Set(all.map((c) => c.slug))))
      .catch(() => (privateSlugs = new Set()));
  // The page only waits for them when this row may show (ADR 0205).
  const mayShow = $derived(project.audience === 'private_community');
  $effect(() => (mayShow ? void read() : pageGate.whenWhole(read)));

  $effect(() => {
    const charter = project.charter;
    if (!charter || !privateSlugs) return;
    void syncListing(project.networkSeed, project.creator, charter, privateSlugs).catch(
      () => undefined,
    );
  });

  const community = $derived(
    project.charter?.tags.map(tagScope).find((s) => s?.kind === 'community')?.slug ?? null,
  );
  const stillPrivate = $derived(
    project.audience === 'private_community' &&
      project.charter?.mode !== 'event' &&
      !!privateSlugs &&
      publicTags(project.charter?.tags ?? [], privateSlugs).length === 0,
  );
</script>

{#if stillPrivate && community}
  <div class="private-row">
    <ToolbarIcon name="lock" />
    <span>
      <strong>{t('Private to {community}', { community })}</strong>
      <small
        >{t(
          "Can't use the network's public means of production. Make it public from ⋯ › Propose edit.",
        )}</small
      >
    </span>
  </div>
{/if}
