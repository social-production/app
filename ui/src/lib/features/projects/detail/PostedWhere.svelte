<script lang="ts">
  import { plural, t } from '#lib/i18n/index.ts';
  import AvatarBadge from '#lib/components/icons/AvatarBadge.svelte';
  import ToolbarIcon from '#lib/components/icons/ToolbarIcon.svelte';
  import type { Scope } from '#lib/domain/scopes.ts';
  import { myClosedCommunities } from '#lib/services/closedCommunities.ts';

  import '#lib/components/styles/ux/privatepost.css';

  /**
   * A new proposal's "Where is it posted?" (ADR 0126): in public, or in one of your private
   * communities, with the warning that a private one can't use what the network owns.
   */
  let { community, onChange }: { community: Scope | null; onChange: (c: Scope | null) => void } =
    $props();

  let communities = $state<Scope[]>([]);
  $effect(() => {
    void myClosedCommunities()
      .then((all) => (communities = all))
      .catch(() => undefined);
  });
</script>

{#if communities.length > 0}
  <div class="posted-where" role="radiogroup" aria-label={t('Where is it posted?')}>
    <label class="posted-row" class:on={!community}>
      <span class="posted-face public" aria-hidden="true"><ToolbarIcon name="globe" /></span>
      <span class="posted-copy">
        <strong>{t('Public')}</strong>
        <small>{t('Anyone can find it, join and vote')}</small>
      </span>
      <input type="radio" name="posted" checked={!community} onchange={() => onChange(null)} />
    </label>
    {#each communities as c (c.id)}
      <label class="posted-row" class:on={community?.id === c.id}>
        <AvatarBadge name={c.handle} />
        <span class="posted-copy">
          <strong>{c.handle}</strong>
          <small>{t('Private community')} · {plural(c.members, '{n} member', '{n} members')}</small>
        </span>
        <input
          type="radio"
          name="posted"
          checked={community?.id === c.id}
          onchange={() => onChange(c)}
        />
      </label>
    {/each}
  </div>
  {#if community}
    <section class="private-warning" aria-label={t('About private proposals')}>
      <span class="private-warning-icon" aria-hidden="true"><ToolbarIcon name="warning" /></span>
      <div>
        <strong>{t("Private proposals can't use what the network owns")}</strong>
        <p>
          {t(
            "Only {community} can see it. It can grow into any type, a productive project too. While it's private it can't use the network's public means of production or collectively owned assets, so no private group controls what everyone owns.",
            { community: community.handle },
          )}
        </p>
        <p>
          {t(
            "To use them later, make it public from Edit. A public proposal can't become private again.",
          )}
        </p>
      </div>
    </section>
  {/if}
{/if}
