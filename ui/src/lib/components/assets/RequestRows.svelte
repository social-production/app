<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { shortDate } from '#lib/domain/botReview.ts';
  import type { AssetRequestItem } from '#lib/domain/assets.ts';

  /** Requests to use assets: what, when, and a Vote link while one is open. */
  interface Props {
    requests: AssetRequestItem[];
    /** Asset names by id, where this project holds them. */
    names: Map<string, string>;
    voteHref: (id: string) => string;
  }

  let { requests, names, voteHref }: Props = $props();

  const when = (r: AssetRequestItem) =>
    r.until ? `${shortDate(r.from)}–${shortDate(r.until)}` : shortDate(r.from);
</script>

<table class="as-table">
  <tbody>
    {#each requests as r (r.id)}
      <tr>
        <td>
          <b>{names.get(r.asset) ?? t('An asset')}{r.count > 1 ? ` ×${r.count}` : ''}</b>
          <small
            >{when(r)} · {r.useUp ? t('used up') : t('lend')}{r.forUser
              ? ` · ${t('for a person')}`
              : ''}</small
          >
          {#if r.note}<small>{r.note}</small>{/if}
        </td>
        <td class="num">
          {#if r.status === 'open'}
            <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the caller resolves it -->
            <a class="assets-link" href={voteHref(r.id)} data-sveltekit-reload>{t('Vote')}</a>
          {:else if r.handedOver}
            <span class="as-st as-use"><i aria-hidden="true"></i>{t('Handed over')}</span>
          {:else}
            <span class="as-st as-here"><i aria-hidden="true"></i>{t('Agreed')}</span>
          {/if}
        </td>
      </tr>
    {/each}
  </tbody>
</table>
