<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { resolve } from '$app/paths';
  import HoldingBodyRow from '#lib/components/assets/HoldingBodyRow.svelte';
  import type { HoldingBody } from '#lib/domain/holding.ts';

  /**
   * The Holding bodies tab of More › Assets (approved mockup "Bodies", 3 Dec): each body with
   * its standing Support/Oppose vote, and what approved, network vote and frozen mean.
   */
  interface Props {
    bodies: HoldingBody[];
    busy: string | null;
    onMark: (body: HoldingBody, m: 'support' | 'oppose' | 'neutral') => void;
  }

  let { bodies, busy, onMark }: Props = $props();
</script>

{#if bodies.length === 0}
  <p class="assets-empty">{t('No holding bodies have applied yet.')}</p>
{:else}
  <ul class="hb-list">
    {#each bodies as body (body.id)}
      <HoldingBodyRow
        {body}
        href={resolve('/assets/bodies/[id]', { id: body.id })}
        busy={busy === body.id}
        onMark={(m) => onMark(body, m)}
      />
    {/each}
  </ul>
{/if}

<dl class="assets-key">
  <div>
    <dt>{t('Approved')}</dt>
    <dd>
      {t('At least 66% of the network supports it. Funds and commons items can be tied to it.')}
    </dd>
  </div>
  <div>
    <dt>{t('Network vote')}</dt>
    <dd>{t('A new application. The whole network votes, like a Platform decision.')}</dd>
  </div>
  <div>
    <dt>{t('Frozen')}</dt>
    <dd>
      {t(
        'Support fell below 66% for too long. Its commons items stay listed and must move to another approved body in the same jurisdiction.',
      )}
    </dd>
  </div>
</dl>
