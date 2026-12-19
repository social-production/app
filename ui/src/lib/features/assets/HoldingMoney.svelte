<script lang="ts">
  import { donorMe, shareDonation } from '#lib/services/donate.ts';
  import { openPayment } from '#lib/services/holding.ts';
  import { t } from '#lib/i18n/index.ts';
  import { resolve } from '$app/paths';
  import DonateSheet from '#lib/components/assets/DonateSheet.svelte';
  import FundRows from '#lib/components/assets/FundRows.svelte';
  import type { AssetItem, FundItem } from '#lib/domain/assets.ts';
  import type { HoldingBody } from '#lib/domain/holding.ts';
  import { inventory, projectFunds } from '#lib/services/assets.ts';
  import { getProject } from '#lib/services/projects.ts';

  /**
   * A holding body's managers and money (approved mockup "Body", 3 Dec): its asset management
   * project with how many assets it keeps and how many are out, then every fund it holds, each
   * with Donate while it raises. Every dollar belongs to one fund; no balance is kept.
   */
  interface Props {
    body: HoldingBody & { project: string };
    /** Its funds, once read: the page counts each purchaser's purchases from them. */
    onFunds?: (funds: FundItem[]) => void;
  }

  let { body, onFunds }: Props = $props();

  let title = $state('');
  let assets = $state<AssetItem[] | null>(null);
  let funds = $state<FundItem[]>([]);
  let donating = $state<FundItem | null>(null);
  let me = $state<{ agent: string; name: string } | null>(null);
  $effect(
    () =>
      void donorMe().then(
        (m) => (me = m),
        () => undefined,
      ),
  );

  $effect(() => {
    const id = body.project;
    getProject(id).then(
      (p) => (title = p.charter?.title ?? ''),
      () => undefined,
    );
    Promise.all([inventory(id), projectFunds(id)]).then(
      ([a, f]) => ((assets = a), (funds = f), onFunds?.(f)),
      () => (assets = []),
    );
  });

  const out = $derived((assets ?? []).filter((a) => a.lent > 0).length);
</script>

<h2>{t('Managers · {n} commons items', { n: assets?.length ?? 0 })}</h2>
<table class="as-table">
  <thead>
    <tr>
      <th>{t('Commons management project')}</th>
      <th class="num">{t('Commons')}</th>
      <th class="num">{t('In use')}</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>
        <a class="assets-link" href={resolve('/projects/[id]', { id: body.project })}
          >{title || t('Commons management')}</a
        >
      </td>
      <td class="num">{assets?.length ?? '…'}</td>
      <td class="num">{assets ? out : '…'}</td>
    </tr>
  </tbody>
</table>

<h2>{t('Money')}</h2>
<p class="assets-soft">{t('Every dollar belongs to one fund. No balance is kept.')}</p>
{#if funds.length}
  <FundRows {funds} onDonate={(f) => (donating = f)} />
{:else if assets}
  <p class="assets-soft">{t('No funds yet.')}</p>
{/if}
<DonateSheet
  fund={donating}
  body={donating ? body : undefined}
  space={title}
  {me}
  onOpen={openPayment}
  onShare={(text, f) => shareDonation(text, f, body.project ?? '')}
  onClose={() => (donating = null)}
/>
