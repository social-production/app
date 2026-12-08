<script lang="ts">
  import { t } from '#lib/i18n/index.ts';
  import { resolve } from '$app/paths';
  import { shortDate } from '#lib/domain/botReview.ts';
  import { STAGE_LABELS, money } from '#lib/domain/assets.ts';
  import type { BuyingFor, MyDonation } from '#lib/services/myAssets.ts';

  /** Mine's second column: the holding bodies you buy for and your named donations. */
  let { buying, donations }: { buying: BuyingFor[]; donations: MyDonation[] } = $props();

  const stage = (d: MyDonation) =>
    d.refunded ? t('Refunded') : t(STAGE_LABELS[d.fund.stage] ?? d.fund.stage);
  const tone = (d: MyDonation) =>
    d.refunded || ['refunded', 'rejected'].includes(d.fund.stage)
      ? 'as-off'
      : d.fund.stage === 'buying'
        ? 'as-use'
        : '';
</script>

<section>
  {#if buying.length}
    <h2>{t('You buy for · {n}', { n: buying.length })}</h2>
    <table class="as-table mine-table">
      <tbody>
        {#each buying as b (b.id)}
          <tr>
            <td>
              <a class="assets-link" href={resolve('/assets/bodies/[id]', { id: b.id })}
                ><b>{b.name}</b></a
              >
              <small
                >{b.waiting
                  ? t('{n} funds are full and waiting for you', { n: b.waiting })
                  : t('Nothing to buy right now')}</small
              >
              {#if b.waiting}
                <a class="mine-act" href={resolve('/assets/bodies/[id]', { id: b.id })}
                  >{t('Record a payment')}</a
                >
              {/if}
              <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved, plus its anchor -->
              <a class="mine-act" href={resolve('/assets/bodies/[id]', { id: b.id }) + '#pay'}
                >{t('Payment options')}</a
              >
            </td>
            <td class="num">
              {#if b.waiting}
                <span class="as-st as-use"
                  ><i aria-hidden="true"></i>{t('{n} to buy', { n: b.waiting })}</span
                >
              {/if}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/if}

  {#if donations.length}
    <h2>{t('Your donations · {n}', { n: donations.length })}</h2>
    <table class="as-table mine-table">
      <tbody>
        {#each donations as d, i (i)}
          {@const f = d.fund}
          <tr>
            <td>
              <b>{f.title}</b>
              <small
                >{t('{group} · you gave {amount} on {date}', {
                  group: f.managerTitle,
                  amount: money(d.amount, f.currency),
                  date: shortDate(d.at),
                })}</small
              >
              {#if !d.refunded && f.stage === 'raising'}
                <div class="mine-bar" aria-hidden="true">
                  <i style:width="{Math.min(100, (f.raised / Math.max(1, f.total)) * 100)}%"></i>
                </div>
              {/if}
            </td>
            <td class="num">
              <span class="as-st {tone(d)}"><i aria-hidden="true"></i>{stage(d)}</span>
              <small
                >{d.refunded
                  ? t('{amount} back', { amount: money(d.amount, f.currency) })
                  : t('{raised} of {total}', {
                      raised: money(f.raised, f.currency),
                      total: money(f.total, f.currency),
                    })}</small
              >
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
    <p class="assets-soft small">
      {t(
        'Only donations you made with your name show here. A private donation’s donor is sealed so only the holding body can read it, for refunds.',
      )}
    </p>
  {/if}
</section>
