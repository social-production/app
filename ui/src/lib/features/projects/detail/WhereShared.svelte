<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';
  import { tagScope } from '#lib/domain/scopes.ts';
  import { publicTags } from '#lib/services/privateProposals.ts';

  import ScopeTagsStep from '../scopes/ScopeTagsStep.svelte';

  import '#lib/components/styles/ux/privatepost.css';

  /**
   * Propose edit's "Where it's shared" (ADR 0126): the space's channels and communities. In a
   * private space its private community stays and a public channel or community can be added,
   * which makes it public once the vote passes. A public space takes only public ones: it can
   * never become private.
   */
  interface Props {
    tags: string[];
    /** Private now: a private network with no public tag yet. */
    isPrivate: boolean;
    privateSlugs: Set<string>;
    onChange: (tags: string[]) => void;
  }

  let { tags, isPrivate, privateSlugs, onChange }: Props = $props();

  const isPrivateTag = (tag: string): boolean => {
    const scope = tagScope(tag);
    return scope?.kind === 'community' && privateSlugs.has(scope.slug);
  };
  const kept = $derived(tags.filter(isPrivateTag));
  const others = $derived(tags.filter((tag) => !isPrivateTag(tag)));
  const goesPublic = $derived(isPrivate && publicTags(tags, privateSlugs).length > 0);

  // A public space never takes a private community; a private one keeps its own.
  const change = (next: string[]): void =>
    onChange([...kept, ...next.filter((tag) => !isPrivateTag(tag))]);
</script>

<section class="where-shared" aria-labelledby="where-shared-title">
  <h3 id="where-shared-title">{t("Where it's shared")}</h3>
  {#each kept as tag (tag)}
    <div class="private-row">
      <ToolbarIcon name="lock" />
      <span><strong>{tag.slice(1)}</strong><small>{t('Private community')}</small></span>
    </div>
  {/each}
  <ScopeTagsStep tags={others} onChange={change} variant="thread" />
  <p class="where-note" class:public={goesPublic}>
    {#if isPrivate}
      {t(
        "Adding a public channel or community makes it public when the vote passes. It can then use the network's public means of production. Public proposals can't go back to private.",
      )}
    {:else}
      {t('Only public channels and communities: a public space stays public.')}
    {/if}
  </p>
</section>
